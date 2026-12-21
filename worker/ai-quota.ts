// AI 세트 한도를 한곳에서 정한다. 지금은 IP마다 하루 5세트와, 서비스 전체 하루 상한(환경 변수 AI_DAILY_SETS)이다.
// 계정이 생기면 Requester에 계정을 더하고 limitFor와 keyOf만 고친다. 부르는 쪽(ai-sets.ts)은 takeSet만 안다.
//
// 하루는 UTC로 센다. IP는 그날 날짜와 함께 SHA-256으로만 바꿔 세고 원문은 저장하지 않는다. 날짜가 섞여 있어 날이
// 바뀌면 같은 IP도 다른 값이 되고, 이틀 지난 줄은 지운다. IP_HASH_SALT(비밀 값)를 두면 해시에 섞는다.

import { problem, type Problem } from "../src/lib/shared/i18n/lib/problem.util.js";

/** 한도를 받는 사람. 지금은 IP뿐이다. */
export type Requester = { kind: "ip"; ip: string };

/** IP 하나가 하루에 만드는 세트 수. */
export const perIpDailySets = 5;

export type QuotaCheck =
  | { ok: true; left: number; limit: number }
  | ({ ok: false; scope: "requester" | "service" } & Problem);

/** 요청에서 한도를 받는 사람을 읽는다. */
export function requesterOf(request: Request): Requester {
  return { kind: "ip", ip: request.headers.get("CF-Connecting-IP") ?? "unknown" };
}

/** 사람마다의 하루 한도. */
export function limitFor(requester: Requester): number {
  switch (requester.kind) {
    case "ip":
      return perIpDailySets;
  }
}

/** 서비스 전체의 하루 한도. 값이 틀리면 0(만들기를 막는다)이다. */
export function serviceLimit(env: Env): number {
  const value = Number(env.AI_DAILY_SETS);
  return Number.isInteger(value) && value > 0 ? value : 0;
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

/** 줄의 수를 하나 올린다. 이미 한도면 올리지 않고 false. */
async function bump(db: D1Database, day: string, who: string, limit: number): Promise<boolean> {
  if (limit <= 0) return false;
  const row = await db
    .prepare(
      `INSERT INTO ai_usage (day, who, sets) VALUES (?1, ?2, 1)
       ON CONFLICT (day, who) DO UPDATE SET sets = sets + 1 WHERE sets < ?3
       RETURNING sets`,
    )
    .bind(day, who, limit)
    .first<{ sets: number }>();
  return row !== null;
}

async function drop(db: D1Database, day: string, who: string): Promise<void> {
  await db
    .prepare("UPDATE ai_usage SET sets = sets - 1 WHERE day = ?1 AND who = ?2 AND sets > 0")
    .bind(day, who)
    .run();
}

/** 세트 하나를 만들 몫을 가져간다. 사람 한도를 먼저 보고, 서비스 한도에 걸리면 가져간 몫을 되돌린다. */
export async function takeSet(
  env: Env,
  requester: Requester,
  now = new Date(),
): Promise<QuotaCheck> {
  const day = dayOf(now);
  const who = await keyOf(env, requester, day);
  const limit = limitFor(requester);
  // 이틀 지난 줄은 지운다. 표가 작아 들를 때마다 지워도 된다.
  const old = dayOf(new Date(now.getTime() - 2 * 86_400_000));
  await env.DB.prepare("DELETE FROM ai_usage WHERE day < ?1").bind(old).run();
  if (!(await bump(env.DB, day, who, limit)))
    return { ok: false, scope: "requester", ...problem("quota_exceeded", { limit }) };
  if (!(await bump(env.DB, day, service, serviceLimit(env)))) {
    await drop(env.DB, day, who);
    return { ok: false, scope: "service", ...problem("service_quota_exceeded") };
  }
  const used = await env.DB.prepare("SELECT sets FROM ai_usage WHERE day = ?1 AND who = ?2")
    .bind(day, who)
    .first<number>("sets");
  return { ok: true, left: Math.max(0, limit - (used ?? limit)), limit };
}

/** 가져간 몫을 되돌린다. 세트를 열다가 실패했을 때 쓴다. */
export async function giveBack(env: Env, requester: Requester, now = new Date()): Promise<void> {
  const day = dayOf(now);
  await drop(env.DB, day, await keyOf(env, requester, day));
  await drop(env.DB, day, service);
}

/** 오늘 더 만들 수 있는 수. 서비스 한도가 다 찼으면 0이다. */
export async function quotaLeft(
  env: Env,
  requester: Requester,
  now = new Date(),
): Promise<{ left: number; limit: number }> {
  const day = dayOf(now);
  const who = await keyOf(env, requester, day);
  const limit = limitFor(requester);
  const { results } = await env.DB.prepare(
    "SELECT who, sets FROM ai_usage WHERE day = ?1 AND who IN (?2, ?3)",
  )
    .bind(day, who, service)
    .run<{ who: string; sets: number }>();
  const used = (key: string) => results.find((row) => row.who === key)?.sets ?? 0;
  const serviceLeft = Math.max(0, serviceLimit(env) - used(service));
  return { left: Math.min(Math.max(0, limit - used(who)), serviceLeft), limit };
}
