// AI 한도를 한곳에서 정한다. 모든 AI 그림을 "그림 장수" 하나로 센다: 세트 하나는 8장, 찾기 탭의 "AI로 그리기"는 4장(안
// 4개), 칸 하나 다시 그리기는 1장이다. IP마다 하루 perIpDailyPictures장이고, 서비스 전체는 하루 AI_DAILY_PICTURES
// (환경 변수)장이다. 세트·다시 그리기를 따로 세던 것을 장수 하나로 모은 까닭: 사용자가 세트를 만들든 아이콘 하나를
// 그리든 같은 몫에서 쓰고, 화면은 "오늘 N장 남음" 하나만 보이면 된다.
// 계정이 생기면 Requester에 계정을 더하고 limitFor와 keyOf만 고친다. 부르는 쪽(ai-sets.ts)은 takePictures와 giveBack만
// 안다.
//
// 서비스 전체 상한(wrangler.jsonc의 AI_DAILY_PICTURES = 280)의 근거. Workers AI 무료 플랜은 하루 10,000 neuron이다.
// - 그림(flux-2-klein-4b, 512px) 한 장: 약 26 neuron(2026-12 계정 사용량으로 잰 값).
// - 글 모델(gemma-4) 한 번: 5~9 neuron, 안전 검사(llama-guard-3-8b) 한 번: 약 3~6 neuron. 일 하나마다 둘을 한 번씩 부른다.
// - 그래서 장당 평균은 세트(8장 + 글 약 15) 약 28, 찾기 안 묶음(4장 + 글 약 15) 약 30, 이름 바꿔 다시 그리기(1장 + 글 약
//   15) 약 41, 그냥 다시 그리기 26 neuron이다. 넉넉히 장당 32로 잡으면 10,000 / 32 ≈ 312장이다.
// - 로컬 개발과 미리 보기(munui-dev)도 같은 계정의 Workers AI를 쓰므로 10% 남짓을 비워 280장으로 둔다(280 × 32 = 8,960).
// IP 한 곳의 하루 40장은 세트 5개(예전 하루 5세트와 같다), 또는 찾기 10번이다.
//
// 하루는 UTC로 센다. IP는 그날 날짜와 함께 SHA-256으로만 바꿔 세고 원문은 저장하지 않는다. 날짜가 섞여 있어 날이
// 바뀌면 같은 IP도 다른 값이 되고, 이틀 지난 줄은 지운다. IP_HASH_SALT(비밀 값)를 두면 해시에 섞는다.

import { aiSetSize, aiSketchSize } from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import type { AiQuota } from "../src/lib/entities/ai-set/model/types.js";
import { problem, type Problem } from "../src/lib/shared/i18n/lib/problem.util.js";

/** 한도를 받는 사람. 지금은 IP뿐이다. */
export type Requester = { kind: "ip"; ip: string };

/** IP 하나가 하루에 그리는 그림 장수. */
export const perIpDailyPictures = 40;

/** 일마다 쓰는 그림 장수. 세트는 칸 수, 찾기는 안의 수, 다시 그리기는 한 장이다. */
export const pictureCosts = { set: aiSetSize, sketch: aiSketchSize, redraw: 1 } as const;

export type QuotaCheck =
  | { ok: true; left: number; limit: number }
  | ({ ok: false; scope: "requester" | "service" } & Problem);

/** 요청에서 한도를 받는 사람을 읽는다. */
export function requesterOf(request: Request): Requester {
  return { kind: "ip", ip: request.headers.get("CF-Connecting-IP") ?? "unknown" };
}

/** 사람마다의 하루 그림 장수. */
export function limitFor(requester: Requester): number {
  switch (requester.kind) {
    case "ip":
      return perIpDailyPictures;
  }
}

/** 서비스 전체의 하루 그림 장수. 값이 틀리면 0(그리기를 막는다)이다. */
export function serviceLimit(env: Env): number {
  const value = Number(env.AI_DAILY_PICTURES);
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

/** 줄의 장수를 count만큼 올린다. 올리면 한도를 넘으면 올리지 않고 null, 올렸으면 올린 뒤의 장수. */
async function bump(
  db: D1Database,
  day: string,
  who: string,
  limit: number,
  count: number,
): Promise<number | null> {
  if (count > limit) return null;
  return db
    .prepare(
      `INSERT INTO ai_usage (day, who, pictures) VALUES (?1, ?2, ?3)
       ON CONFLICT (day, who) DO UPDATE SET pictures = pictures + ?3 WHERE pictures + ?3 <= ?4
       RETURNING pictures`,
    )
    .bind(day, who, count, limit)
    .first<number>("pictures");
}

async function drop(db: D1Database, day: string, who: string, count: number): Promise<void> {
  await db
    .prepare("UPDATE ai_usage SET pictures = max(0, pictures - ?3) WHERE day = ?1 AND who = ?2")
    .bind(day, who, count)
    .run();
}

/** 이 사람과 서비스 전체가 그날 쓴 장수. */
async function usedOf(env: Env, day: string, who: string): Promise<{ mine: number; all: number }> {
  const { results } = await env.DB.prepare(
    "SELECT who, pictures FROM ai_usage WHERE day = ?1 AND who IN (?2, ?3)",
  )
    .bind(day, who, service)
    .run<{ who: string; pictures: number }>();
  const used = (key: string) => results.find((row) => row.who === key)?.pictures ?? 0;
  return { mine: used(who), all: used(service) };
}

/** 남은 장수: 사람 한도와 서비스 한도 가운데 작은 쪽. */
function leftOf(env: Env, requester: Requester, used: { mine: number; all: number }): number {
  return Math.max(0, Math.min(limitFor(requester) - used.mine, serviceLimit(env) - used.all));
}

/**
 * 그림 count장을 그릴 몫을 가져간다. 사람 한도를 먼저 보고, 서비스 한도에 걸리면 가져간 몫을 되돌린다. 모자라면 한
 * 장도 가져가지 않는다(세트 8장 가운데 몇 장만 그리지 않는다).
 */
export async function takePictures(
  env: Env,
  requester: Requester,
  count: number,
  now = new Date(),
): Promise<QuotaCheck> {
  const day = dayOf(now);
  const who = await keyOf(env, requester, day);
  const limit = limitFor(requester);
  // 이틀 지난 줄은 지운다. 표가 작아 들를 때마다 지워도 된다.
  const old = dayOf(new Date(now.getTime() - 2 * 86_400_000));
  await env.DB.prepare("DELETE FROM ai_usage WHERE day < ?1").bind(old).run();
  const mine = await bump(env.DB, day, who, limit, count);
  if (mine === null) {
    const used = await usedOf(env, day, who);
    const left = Math.max(0, limit - used.mine);
    return {
      ok: false,
      scope: "requester",
      ...problem("quota_exceeded", { limit, left, need: count }),
    };
  }
  if ((await bump(env.DB, day, service, serviceLimit(env), count)) === null) {
    await drop(env.DB, day, who, count);
    return { ok: false, scope: "service", ...problem("service_quota_exceeded") };
  }
  return { ok: true, left: leftOf(env, requester, await usedOf(env, day, who)), limit };
}

/** 가져간 몫을 되돌린다. 그리다가 실패한 장수만큼 쓴다. */
export async function giveBack(
  env: Env,
  requester: Requester,
  count: number,
  now = new Date(),
): Promise<void> {
  if (count <= 0) return;
  const day = dayOf(now);
  await drop(env.DB, day, await keyOf(env, requester, day), count);
  await drop(env.DB, day, service, count);
}

/** 오늘 더 그릴 장수와 일마다 쓰는 장수. 서비스 한도가 다 찼으면 0이다. */
export async function quotaLeft(
  env: Env,
  requester: Requester,
  now = new Date(),
): Promise<AiQuota> {
  const day = dayOf(now);
  const used = await usedOf(env, day, await keyOf(env, requester, day));
  return { left: leftOf(env, requester, used), limit: limitFor(requester), costs: pictureCosts };
}
