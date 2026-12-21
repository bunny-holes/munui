// AI 세트 한도를 한곳에서 정한다. 두 가지를 센다: 세트 열기(8칸을 그린다)와 칸 하나 다시 그리기. IP마다 하루 5세트와
// 다시 그리기 20칸이고, 서비스 전체는 하루 AI_DAILY_SETS(환경 변수)세트와 그 두 배 칸의 다시 그리기다. 다시 그리기를
// 세트 한도에서 빼지 않고 칸으로 따로 세는 까닭: 마음에 들지 않는 칸 하나 때문에 세트를 통째로 다시 열면 그림 8장 값을
// 치르지만, 칸으로 세면 1장 값이다(그림 하나가 약 26 neuron, 2026-12 값).
// 계정이 생기면 Requester에 계정을 더하고 limitFor와 keyOf만 고친다. 부르는 쪽(ai-sets.ts)은 takeSet과 takeRedraw만 안다.
//
// 하루는 UTC로 센다. IP는 그날 날짜와 함께 SHA-256으로만 바꿔 세고 원문은 저장하지 않는다. 날짜가 섞여 있어 날이
// 바뀌면 같은 IP도 다른 값이 되고, 이틀 지난 줄은 지운다. IP_HASH_SALT(비밀 값)를 두면 해시에 섞는다.

import { problem, type Problem } from "../src/lib/shared/i18n/lib/problem.util.js";

/** 한도를 받는 사람. 지금은 IP뿐이다. */
export type Requester = { kind: "ip"; ip: string };

/** IP 하나가 하루에 만드는 세트 수. */
export const perIpDailySets = 5;

/** IP 하나가 하루에 다시 그리는 칸 수. */
export const perIpDailyRedraws = 20;

/** 서비스 전체에서 하루에 다시 그리는 칸 수는 하루 세트 상한의 이 배수다. */
export const serviceRedrawsPerSet = 2;

/** 세는 것: 세트 열기와 칸 다시 그리기. 값은 ai_usage의 열 이름이다. */
export type QuotaKind = "sets" | "redraws";

export type QuotaCheck =
  | { ok: true; left: number; limit: number }
  | ({ ok: false; scope: "requester" | "service" } & Problem);

/** 요청에서 한도를 받는 사람을 읽는다. */
export function requesterOf(request: Request): Requester {
  return { kind: "ip", ip: request.headers.get("CF-Connecting-IP") ?? "unknown" };
}

/** 사람마다의 하루 한도. */
export function limitFor(requester: Requester, kind: QuotaKind = "sets"): number {
  switch (requester.kind) {
    case "ip":
      return kind === "sets" ? perIpDailySets : perIpDailyRedraws;
  }
}

/** 서비스 전체의 하루 한도. 값이 틀리면 0(만들기와 다시 그리기를 막는다)이다. */
export function serviceLimit(env: Env, kind: QuotaKind = "sets"): number {
  const value = Number(env.AI_DAILY_SETS);
  const sets = Number.isInteger(value) && value > 0 ? value : 0;
  return kind === "sets" ? sets : sets * serviceRedrawsPerSet;
}

/** UTC 날짜(`2026-12-21`). */
export function dayOf(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function saltOf(env: Env): string {
  return (env as { IP_HASH_SALT?: string }).IP_HASH_SALT ?? "";
}

/** 그날 이 사람을 세는 값(64자 16진수). 신고에서도 한 사람을 하나로 세는 데 쓴다. */
export async function keyOf(env: Env, requester: Requester, day: string): Promise<string> {
  switch (requester.kind) {
    case "ip":
      return sha256Hex(`munui:ip:${day}:${requester.ip}:${saltOf(env)}`);
  }
}

const service = "*";

/** 줄의 수를 하나 올린다. 이미 한도면 올리지 않고 false. 열 이름(kind)은 QuotaKind 둘 중 하나라 글에 바로 넣는다. */
async function bump(
  db: D1Database,
  day: string,
  who: string,
  limit: number,
  kind: QuotaKind,
): Promise<boolean> {
  if (limit <= 0) return false;
  const row = await db
    .prepare(
      `INSERT INTO ai_usage (day, who, ${kind}) VALUES (?1, ?2, 1)
       ON CONFLICT (day, who) DO UPDATE SET ${kind} = ${kind} + 1 WHERE ${kind} < ?3
       RETURNING ${kind}`,
    )
    .bind(day, who, limit)
    .first();
  return row !== null;
}

async function drop(db: D1Database, day: string, who: string, kind: QuotaKind): Promise<void> {
  await db
    .prepare(
      `UPDATE ai_usage SET ${kind} = ${kind} - 1 WHERE day = ?1 AND who = ?2 AND ${kind} > 0`,
    )
    .bind(day, who)
    .run();
}

/** 한도에 걸렸을 때의 오류 코드(화면 글 `apiError.<코드>`). */
const overCodes = { sets: "quota_exceeded", redraws: "redraw_quota_exceeded" } as const;
const serviceCodes = {
  sets: "service_quota_exceeded",
  redraws: "service_redraw_quota_exceeded",
} as const;

/** 몫 하나를 가져간다. 사람 한도를 먼저 보고, 서비스 한도에 걸리면 가져간 몫을 되돌린다. */
async function take(
  env: Env,
  requester: Requester,
  kind: QuotaKind,
  now: Date,
): Promise<QuotaCheck> {
  const day = dayOf(now);
  const who = await keyOf(env, requester, day);
  const limit = limitFor(requester, kind);
  // 이틀 지난 줄은 지운다. 표가 작아 들를 때마다 지워도 된다.
  const old = dayOf(new Date(now.getTime() - 2 * 86_400_000));
  await env.DB.prepare("DELETE FROM ai_usage WHERE day < ?1").bind(old).run();
  if (!(await bump(env.DB, day, who, limit, kind)))
    return { ok: false, scope: "requester", ...problem(overCodes[kind], { limit }) };
  if (!(await bump(env.DB, day, service, serviceLimit(env, kind), kind))) {
    await drop(env.DB, day, who, kind);
    return { ok: false, scope: "service", ...problem(serviceCodes[kind]) };
  }
  const used = await env.DB.prepare(
    `SELECT ${kind} AS used FROM ai_usage WHERE day = ?1 AND who = ?2`,
  )
    .bind(day, who)
    .first<number>("used");
  return { ok: true, left: Math.max(0, limit - (used ?? limit)), limit };
}

/** 세트 하나를 만들 몫을 가져간다. */
export function takeSet(env: Env, requester: Requester, now = new Date()): Promise<QuotaCheck> {
  return take(env, requester, "sets", now);
}

/** 칸 하나를 다시 그릴 몫을 가져간다. */
export function takeRedraw(env: Env, requester: Requester, now = new Date()): Promise<QuotaCheck> {
  return take(env, requester, "redraws", now);
}

/** 가져간 몫을 되돌린다. 세트를 열거나 칸을 다시 그리다가 실패했을 때 쓴다. */
export async function giveBack(
  env: Env,
  requester: Requester,
  kind: QuotaKind = "sets",
  now = new Date(),
): Promise<void> {
  const day = dayOf(now);
  await drop(env.DB, day, await keyOf(env, requester, day), kind);
  await drop(env.DB, day, service, kind);
}

/** 오늘 더 만들 세트 수와 더 다시 그릴 칸 수. 서비스 한도가 다 찼으면 0이다. */
export async function quotaLeft(
  env: Env,
  requester: Requester,
  now = new Date(),
): Promise<{ left: number; limit: number; redrawLeft: number; redrawLimit: number }> {
  const day = dayOf(now);
  const who = await keyOf(env, requester, day);
  const { results } = await env.DB.prepare(
    "SELECT who, sets, redraws FROM ai_usage WHERE day = ?1 AND who IN (?2, ?3)",
  )
    .bind(day, who, service)
    .run<{ who: string; sets: number; redraws: number }>();
  const used = (key: string, kind: QuotaKind) =>
    results.find((row) => row.who === key)?.[kind] ?? 0;
  const left = (kind: QuotaKind) => {
    const serviceLeft = Math.max(0, serviceLimit(env, kind) - used(service, kind));
    return Math.min(Math.max(0, limitFor(requester, kind) - used(who, kind)), serviceLeft);
  };
  return {
    left: left("sets"),
    limit: limitFor(requester, "sets"),
    redrawLeft: left("redraws"),
    redrawLimit: limitFor(requester, "redraws"),
  };
}
