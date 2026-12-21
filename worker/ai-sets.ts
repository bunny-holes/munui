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
import { clientOf, json } from "./suggestions.js";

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

const busy = () =>
  json({ error: "AI가 답하지 않습니다. 잠시 뒤에 다시 해 주세요." }, 503, { "Retry-After": "30" });
const unsafe = () =>
  json({ error: "이 주제나 이름으로는 만들 수 없습니다. 다른 말로 적어 주세요." }, 422);
const gone = () => json({ error: "신고가 쌓여 내린 세트입니다." }, 410);
const missing = () => json({ error: "없는 세트입니다." }, 404);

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
    : json({ error: "무늬에서 보내 주세요." }, 403);
}

/** 이름 제안·만들기·신고가 너무 잦으면 막는다. IP는 세기만 한다. */
async function tooOften(request: Request, env: Env): Promise<Response | null> {
  const { success } = await env.AI_LIMIT.limit({
    key: request.headers.get("CF-Connecting-IP") ?? "unknown",
  });
  return success
    ? null
    : json({ error: "잠시 뒤에 다시 해 주세요." }, 429, { "Retry-After": "60" });
}

async function readJson(request: Request): Promise<{ value: unknown } | Response> {
  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    return json({ error: "요청을 읽지 못했습니다." }, 415);
  if (Number(request.headers.get("Content-Length") ?? 0) > maxJsonBytes)
    return json({ error: "요청이 너무 깁니다." }, 413);
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxJsonBytes)
    return json({ error: "요청이 너무 깁니다." }, 413);
  try {
    return { value: JSON.parse(text) };
  } catch {
    return json({ error: "요청을 읽지 못했습니다." }, 400);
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
  if (!topic.ok) return json({ error: topic.error }, 400);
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
  if (!owner) return json({ error: "작업창 열쇠가 없습니다." }, 400);
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const draft = checkAiDraft(read.value);
  if (!draft.ok) return json({ error: draft.error }, 400);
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
  if (!quota.ok) return json({ error: quota.error }, 429);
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
    return json({ error: "세트를 저장하지 못했습니다." }, 500);
  }
}

/** `POST …/report`: 신고를 적는다. 그날 같은 IP의 신고는 하나로 센다. */
async function report(request: Request, env: Env, row: Row): Promise<Response> {
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const raw = (read.value as { reason?: unknown } | null)?.reason;
  if (raw !== undefined && typeof raw !== "string")
    return json({ error: "까닭을 읽지 못했습니다." }, 400);
  const reason = raw?.trim() || null;
  if (reason && reason.length > aiLimits.reason)
    return json({ error: `까닭은 ${aiLimits.reason}자까지입니다.` }, 400);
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
  if (!(row.ready & (1 << index))) return json({ error: "아직 만들지 않은 칸입니다." }, 404);
  const object = await env.AI_ICONS.get(objectKey(row.id, index, row.style));
  if (!object) return json({ error: "그림을 찾지 못했습니다." }, 404);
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
  if (row.ready & (1 << index)) return json({ error: "이미 올린 칸입니다." }, 409);
  if (!(await env.AI_ICONS.head(objectKey(row.id, index, "raw"))))
    return json({ error: "아직 그리지 않은 칸입니다." }, 409);
  const type = row.style === "glyph" ? "image/svg+xml" : "image/png";
  if (!request.headers.get("Content-Type")?.startsWith(type))
    return json({ error: "그림 형식이 맞지 않습니다." }, 415);
  const max = row.style === "glyph" ? maxGlyphBytes : maxColorBytes;
  if (Number(request.headers.get("Content-Length") ?? 0) > max)
    return json({ error: "그림이 너무 큽니다." }, 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > max) return json({ error: "그림이 너무 큽니다." }, 413);

  let body: string | Uint8Array;
  if (row.style === "glyph") {
    const svg = cleanGlyphSvg(new TextDecoder().decode(bytes));
    if (!svg) return json({ error: "SVG를 읽지 못했습니다." }, 400);
    body = svg;
  } else {
    const size = pngSize(bytes);
    if (!size || size.width !== size.height || size.width < 32 || size.width > 1024)
      return json({ error: "PNG를 읽지 못했습니다." }, 400);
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
    if (!read) return json({ error: "GET으로 부르세요." }, 405, { Allow: "GET" });
    return json(await quotaLeft(env, requesterOf(request)));
  }
  if (pathname === "/api/ai/ideas" || pathname === "/api/ai/sets") {
    if (method !== "POST") return json({ error: "POST로 부르세요." }, 405, { Allow: "POST" });
    const blocked = foreign(request);
    if (blocked) return blocked;
    return pathname === "/api/ai/ideas" ? ideas(request, env) : create(request, env);
  }

  const match = setPath.exec(pathname);
  if (!match) return json({ error: "없는 주소입니다." }, 404);
  const [, id, part, at] = match;
  const index = at === undefined ? -1 : Number(at);
  if (part?.startsWith("icons") && !(index >= 0 && index < aiSetSize))
    return json({ error: "없는 칸입니다." }, 404);

  if (!read) {
    const blocked = foreign(request);
    if (blocked) return blocked;
  }
  const row = await findSet(env, id);
  if (!row) return missing();
  if (row.hidden) return gone();

  if (part === undefined) {
    if (!read) return json({ error: "GET으로 부르세요." }, 405, { Allow: "GET" });
    return json(toSet(row, await clientOf(request)));
  }
  if (part === "report") {
    if (method !== "POST") return json({ error: "POST로 부르세요." }, 405, { Allow: "POST" });
    return report(request, env, row);
  }
  if (read) return icon(env, row, index);
  if (method !== "POST" && method !== "PUT")
    return json({ error: "GET, POST, PUT으로 부르세요." }, 405, { Allow: "GET, POST, PUT" });
  // 그리기와 올리기는 만든 작업창만 한다.
  if ((await clientOf(request)) !== row.owner)
    return json({ error: "이 세트를 만든 작업창에서만 할 수 있습니다." }, 403);
  return method === "POST" ? draw(env, row, index) : upload(request, env, row, index);
}
