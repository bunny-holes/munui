// AI 아이콘 세트. 주제로 이름을 제안하고(글 모델), 세트를 열고(하루 한도), 칸마다 그림 모델로 그린 원본 PNG를 R2에
// 둔다. 작업창이 원본을 다듬어(단색은 SVG로 따고, 컬러는 흰 바탕을 지워) 올리면 다시 검사해 저장하고, 공유 주소로 누구나
// 본다. 주제와 이름은 먼저 Llama Guard로 거른다. 세트를 만든 작업창은 열쇠(SHA-256)로 알아본다.
import {
  aiLimits,
  aiSetSize,
  checkAiDraft,
  checkTopic,
  cleanGlyphSvg,
  maxColorBytes,
  maxGlyphBytes,
  pngSize,
} from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import type { AiIdeas, AiSet, AiStyle } from "../src/lib/entities/ai-set/model/types.js";
import { drawImage, imagePrompt, isSafe, runnerOf, suggestNames, toSubjects } from "./ai-models.js";
import { dayOf, giveBack, keyOf, quotaLeft, requesterOf, takeSet } from "./ai-quota.js";
import { clientOf, fail, json, refused } from "./suggestions.js";

interface Row {
  id: string;
  topic: string;
  style: AiStyle;
  names: string;
  subjects: string;
  seed: number;
  owner: string;
  ready: number;
  hidden: number;
  created_at: string;
}

/** 다른 IP에서 이만큼 신고가 모이면 세트를 내린다. 운영자는 D1에서 hidden을 되돌릴 수 있다. */
export const hideAfterReports = 3;

/** 받는 JSON의 크기 한도. 이름 8개와 주제를 UTF-8로 담고도 넉넉하다. */
const maxJsonBytes = 4 * 1024;

const busy = () => fail(503, "ai_busy", undefined, { "Retry-After": "30" });
const unsafe = () => fail(422, "ai_unsafe");
const gone = () => fail(410, "set_hidden");
const missing = () => fail(404, "set_not_found");
const methods = (allow: string) => fail(405, "method_not_allowed", { allow }, { Allow: allow });

/** R2 열쇠: 원본 PNG와 다듬은 그림. */
function objectKey(id: string, index: number, kind: "raw" | AiStyle): string {
  if (kind === "raw") return `sets/${id}/raw/${index}.png`;
  return `sets/${id}/${index}.${kind === "glyph" ? "svg" : "png"}`;
}

function toSet(row: Row, client: string | null): AiSet {
  return {
    id: row.id,
    topic: row.topic,
    style: row.style,
    names: JSON.parse(row.names) as string[],
    ready: Array.from({ length: aiSetSize }, (_, index) => (row.ready & (1 << index)) !== 0),
    createdAt: row.created_at,
    mine: client !== null && client === row.owner,
  };
}

/** 세트 id: 숫자와 영문 12자. */
function newId(): string {
  const letters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  return [...crypto.getRandomValues(new Uint8Array(12))]
    .map((byte) => letters[byte % letters.length])
    .join("");
}

function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] % 2_147_483_647;
}

/** 다른 사이트의 페이지가 보내지 못하게 한다(건의와 같다). */
function foreign(request: Request): Response | null {
  return request.headers.get("Origin") === new URL(request.url).origin
    ? null
    : fail(403, "foreign_origin");
}

/** 이름 제안·만들기·신고가 너무 잦으면 막는다. IP는 세기만 한다. */
async function tooOften(request: Request, env: Env): Promise<Response | null> {
  const { success } = await env.AI_LIMIT.limit({
    key: request.headers.get("CF-Connecting-IP") ?? "unknown",
  });
  return success ? null : fail(429, "too_often", undefined, { "Retry-After": "60" });
}

async function readJson(request: Request): Promise<{ value: unknown } | Response> {
  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    return fail(415, "request_unreadable");
  if (Number(request.headers.get("Content-Length") ?? 0) > maxJsonBytes)
    return fail(413, "request_too_long");
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxJsonBytes)
    return fail(413, "request_too_long");
  try {
    return { value: JSON.parse(text) };
  } catch {
    return fail(400, "request_unreadable");
  }
}

async function findSet(env: Env, id: string): Promise<Row | null> {
  return env.DB.prepare("SELECT * FROM ai_sets WHERE id = ?1").bind(id).first<Row>();
}

/** `POST /api/ai/ideas`: 주제를 거르고 아이콘 이름 8개를 제안한다. */
async function ideas(request: Request, env: Env): Promise<Response> {
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const topic = checkTopic((read.value as { topic?: unknown } | null)?.topic);
  if (!topic.ok) return refused(400, topic);
  const limited = await tooOften(request, env);
  if (limited) return limited;
  const ai = runnerOf(env);
  try {
    if (!(await isSafe(ai, topic.value))) return unsafe();
    const body: AiIdeas = { names: await suggestNames(ai, topic.value) };
    return json(body);
  } catch {
    return busy();
  }
}

/** `POST /api/ai/sets`: 하루 한도를 하나 쓰고 세트를 연다. 그림은 칸마다 따로 그린다. */
async function create(request: Request, env: Env): Promise<Response> {
  const owner = await clientOf(request);
  if (!owner) return fail(400, "client_key_missing");
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const draft = checkAiDraft(read.value);
  if (!draft.ok) return refused(400, draft);
  const limited = await tooOften(request, env);
  if (limited) return limited;

  const { topic, names, style } = draft.value;
  const ai = runnerOf(env);
  let subjects: string[];
  try {
    if (!(await isSafe(ai, `${topic}\n${names.join(", ")}`))) return unsafe();
    subjects = await toSubjects(ai, topic, names);
  } catch {
    return busy();
  }

  const requester = requesterOf(request);
  const quota = await takeSet(env, requester);
  if (!quota.ok) return refused(429, quota);
  try {
    const row = await env.DB.prepare(
      `INSERT INTO ai_sets (id, topic, style, names, subjects, seed, owner)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) RETURNING *`,
    )
      .bind(
        newId(),
        topic,
        style,
        JSON.stringify(names),
        JSON.stringify(subjects),
        newSeed(),
        owner,
      )
      .first<Row>();
    if (!row) throw new Error("세트를 저장하지 못했습니다.");
    return json(toSet(row, owner), 201);
  } catch {
    await giveBack(env, requester);
    return fail(500, "set_not_saved");
  }
}

/** `POST …/report`: 신고를 적는다. 그날 같은 IP의 신고는 하나로 센다. */
async function report(request: Request, env: Env, row: Row): Promise<Response> {
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const raw = (read.value as { reason?: unknown } | null)?.reason;
  if (raw !== undefined && typeof raw !== "string") return fail(400, "reason_unreadable");
  const reason = raw?.trim() || null;
  if (reason && reason.length > aiLimits.reason)
    return fail(400, "reason_too_long", { max: aiLimits.reason });
  const limited = await tooOften(request, env);
  if (limited) return limited;
  const reporter = await keyOf(env, requesterOf(request), dayOf(new Date()));
  await env.DB.prepare(
    "INSERT OR IGNORE INTO ai_reports (set_id, reporter, reason) VALUES (?1, ?2, ?3)",
  )
    .bind(row.id, reporter, reason)
    .run();
  await env.DB.prepare(
    `UPDATE ai_sets SET hidden = 1
     WHERE id = ?1 AND (SELECT count(*) FROM ai_reports WHERE set_id = ?1) >= ?2`,
  )
    .bind(row.id, hideAfterReports)
    .run();
  return json({ ok: true }, 201);
}

/** `GET …/icons/<n>`: 다듬은 그림. 공유 페이지와 작업창이 쓴다. */
async function icon(env: Env, row: Row, index: number): Promise<Response> {
  if (!(row.ready & (1 << index))) return fail(404, "icon_not_ready");
  const object = await env.AI_ICONS.get(objectKey(row.id, index, row.style));
  if (!object) return fail(404, "icon_missing");
  return new Response(object.body, {
    headers: {
      "Content-Type": row.style === "glyph" ? "image/svg+xml" : "image/png",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      // SVG를 주소로 바로 열어도 스크립트가 돌지 않게 한다. 검사로 이미 걸렀지만 한 겹 더 둔다.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}

/** `POST …/icons/<n>`: 그림 모델로 칸 하나를 그려 원본을 R2에 두고 돌려준다. 이미 그렸으면 그것을 준다. */
async function draw(env: Env, row: Row, index: number): Promise<Response> {
  const key = objectKey(row.id, index, "raw");
  const headers = { "Content-Type": "image/png", "Cache-Control": "no-store" };
  const saved = await env.AI_ICONS.get(key);
  if (saved) return new Response(saved.body, { headers });
  const subjects = JSON.parse(row.subjects) as string[];
  let png: Uint8Array;
  try {
    png = await drawImage(runnerOf(env), imagePrompt(subjects[index], row.style), row.seed);
  } catch {
    return busy();
  }
  await env.AI_ICONS.put(key, png, { httpMetadata: { contentType: "image/png" } });
  return new Response(png, { headers });
}

/** `PUT …/icons/<n>`: 작업창이 다듬은 그림을 검사해 저장한다. 칸마다 한 번만 받는다. */
async function upload(request: Request, env: Env, row: Row, index: number): Promise<Response> {
  if (row.ready & (1 << index)) return fail(409, "icon_uploaded");
  if (!(await env.AI_ICONS.head(objectKey(row.id, index, "raw"))))
    return fail(409, "icon_not_drawn");
  const type = row.style === "glyph" ? "image/svg+xml" : "image/png";
  if (!request.headers.get("Content-Type")?.startsWith(type)) return fail(415, "image_type");
  const max = row.style === "glyph" ? maxGlyphBytes : maxColorBytes;
  if (Number(request.headers.get("Content-Length") ?? 0) > max) return fail(413, "image_too_large");
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > max) return fail(413, "image_too_large");

  let body: string | Uint8Array;
  if (row.style === "glyph") {
    const svg = cleanGlyphSvg(new TextDecoder().decode(bytes));
    if (!svg) return fail(400, "svg_unreadable");
    body = svg;
  } else {
    const size = pngSize(bytes);
    if (!size || size.width !== size.height || size.width < 32 || size.width > 1024)
      return fail(400, "png_unreadable");
    body = bytes;
  }
  await env.AI_ICONS.put(objectKey(row.id, index, row.style), body, {
    httpMetadata: { contentType: type },
  });
  await env.DB.prepare("UPDATE ai_sets SET ready = ready | ?1 WHERE id = ?2")
    .bind(1 << index, row.id)
    .run();
  return new Response(null, { status: 204 });
}

const setPath = /^\/api\/ai\/sets\/([0-9A-Za-z]{12})(?:\/(report|icons\/(\d+)))?$/;

/** `/api/ai/*`를 받는다. */
export async function handleAi(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  const method = request.method;
  const read = method === "GET" || method === "HEAD";

  if (pathname === "/api/ai/quota") {
    if (!read) return methods("GET");
    return json(await quotaLeft(env, requesterOf(request)));
  }
  if (pathname === "/api/ai/ideas" || pathname === "/api/ai/sets") {
    if (method !== "POST") return methods("POST");
    const blocked = foreign(request);
    if (blocked) return blocked;
    return pathname === "/api/ai/ideas" ? ideas(request, env) : create(request, env);
  }

  const match = setPath.exec(pathname);
  if (!match) return fail(404, "not_found");
  const [, id, part, at] = match;
  const index = at === undefined ? -1 : Number(at);
  if (part?.startsWith("icons") && !(index >= 0 && index < aiSetSize))
    return fail(404, "icon_not_found");

  if (!read) {
    const blocked = foreign(request);
    if (blocked) return blocked;
  }
  const row = await findSet(env, id);
  if (!row) return missing();
  if (row.hidden) return gone();

  if (part === undefined) {
    if (!read) return methods("GET");
    return json(toSet(row, await clientOf(request)));
  }
  if (part === "report") {
    if (method !== "POST") return methods("POST");
    return report(request, env, row);
  }
  if (read) return icon(env, row, index);
  if (method !== "POST" && method !== "PUT") return methods("GET, POST, PUT");
  // 그리기와 올리기는 만든 작업창만 한다.
  if ((await clientOf(request)) !== row.owner) return fail(403, "not_owner");
  return method === "POST" ? draw(env, row, index) : upload(request, env, row, index);
}
