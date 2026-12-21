// AI 아이콘 세트. 주제로 이름을 제안하고(글 모델), 세트를 열고(하루 한도), 칸마다 그림 모델로 그린 원본 PNG를 R2에
// 둔다. 작업창이 원본을 다듬어(단색은 SVG로 따고, 컬러는 흰 바탕을 지워) 올리면 다시 검사해 저장하고, 공유 주소로 누구나
// 본다. 주제와 이름은 먼저 Llama Guard로 거른다. 세트를 만든 작업창은 열쇠(SHA-256)로 알아본다. 만든 작업창은 칸 하나를
// 새 seed로 다시 그릴 수 있다(하루 다시 그리기 한도).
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
import {
  drawImage,
  imagePrompt,
  isSafe,
  planSubjects,
  runnerOf,
  suggestNames,
} from "./ai-models.js";
import { dayOf, giveBack, keyOf, quotaLeft, requesterOf, takeRedraw, takeSet } from "./ai-quota.js";
import { clientOf, fail, json, refused } from "./suggestions.js";

interface Row {
  id: string;
  topic: string;
  style: AiStyle;
  names: string;
  subjects: string;
  /** 컬러 세트가 칸마다 같이 쓰는 색 셋. 예전 세트는 빈 글이다. */
  palette: string;
  seed: number;
  /** 칸마다 다시 그린 횟수(JSON 수 배열). */
  tries: string;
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

/** 칸마다 다시 그린 횟수. 읽지 못하면 0이다. */
function triesOf(row: Row): number[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.tries);
  } catch {
    parsed = null;
  }
  return Array.from({ length: aiSetSize }, (_, index) => {
    const value = Array.isArray(parsed) ? Number(parsed[index]) : 0;
    return Number.isInteger(value) && value > 0 ? value : 0;
  });
}

/**
 * 칸의 그림 seed. 처음에는 세트의 seed이고, 다시 그릴 때마다 하나씩 옮긴 seed다. seed가 가깝다고 그림이 닮지는
 * 않지만, 칸과 횟수만 알면 같은 그림을 다시 얻을 수 있다. 세트의 고른 모양은 같은 틀의 프롬프트와 팔레트가 맡는다.
 */
export function cellSeed(seed: number, tries: number): number {
  return (seed + tries) % 2_147_483_647;
}

function toSet(row: Row, client: string | null): AiSet {
  return {
    id: row.id,
    topic: row.topic,
    style: row.style,
    names: JSON.parse(row.names) as string[],
    ready: Array.from({ length: aiSetSize }, (_, index) => (row.ready & (1 << index)) !== 0),
    versions: triesOf(row),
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
  let plan: Awaited<ReturnType<typeof planSubjects>>;
  try {
    if (!(await isSafe(ai, `${topic}\n${names.join(", ")}`))) return unsafe();
    plan = await planSubjects(ai, topic, names);
  } catch {
    return busy();
  }

  const requester = requesterOf(request);
  const quota = await takeSet(env, requester);
  if (!quota.ok) return refused(429, quota);
  try {
    const row = await env.DB.prepare(
      `INSERT INTO ai_sets (id, topic, style, names, subjects, palette, seed, owner)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) RETURNING *`,
    )
      .bind(
        newId(),
        topic,
        style,
        JSON.stringify(names),
        JSON.stringify(plan.subjects),
        plan.palette,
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
  let png: Uint8Array;
  try {
    png = await drawCell(env, row, index, triesOf(row)[index]);
  } catch {
    return busy();
  }
  await env.AI_ICONS.put(key, png, { httpMetadata: { contentType: "image/png" } });
  return new Response(png, { headers });
}

/** 칸 하나를 그 칸의 seed로 그린다. */
function drawCell(env: Env, row: Row, index: number, tries: number): Promise<Uint8Array> {
  const subjects = JSON.parse(row.subjects) as string[];
  return drawImage(
    runnerOf(env),
    imagePrompt(subjects[index], row.style, row.palette),
    cellSeed(row.seed, tries),
  );
}

/**
 * `POST …/icons/<n>/redraw`: 칸 하나를 새 seed로 다시 그린다. 하루 다시 그리기 몫을 하나 쓰고, 원본을 바꾸고, 칸의
 * 판을 올리고 다 됨 표시를 지운다. 작업창이 받은 원본을 다듬어 다시 올린다(PUT). 그리다 실패하면 몫을 되돌리고 칸은
 * 그대로 둔다. 새 판은 `X-Munui-Version` 머리에 싣는다.
 */
async function redraw(request: Request, env: Env, row: Row, index: number): Promise<Response> {
  const requester = requesterOf(request);
  const quota = await takeRedraw(env, requester);
  if (!quota.ok) return refused(429, quota);
  const tries = triesOf(row)[index] + 1;
  let png: Uint8Array;
  try {
    png = await drawCell(env, row, index, tries);
  } catch {
    await giveBack(env, requester, "redraws");
    return busy();
  }
  await env.AI_ICONS.put(objectKey(row.id, index, "raw"), png, {
    httpMetadata: { contentType: "image/png" },
  });
  await env.DB.prepare(
    `UPDATE ai_sets SET tries = json_set(tries, ?1, ?2), ready = ready & ~?3
     WHERE id = ?4`,
  )
    .bind(`$[${index}]`, tries, 1 << index, row.id)
    .run();
  return new Response(png, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
      "X-Munui-Version": String(tries),
    },
  });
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

const setPath = /^\/api\/ai\/sets\/([0-9A-Za-z]{12})(?:\/(report|icons\/(\d+)(\/redraw)?))?$/;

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
  const [, id, part, at, again] = match;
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
  if (again) {
    if (method !== "POST") return methods("POST");
  } else {
    if (read) return icon(env, row, index);
    if (method !== "POST" && method !== "PUT") return methods("GET, POST, PUT");
  }
  // 그리기와 다시 그리기, 올리기는 만든 작업창만 한다.
  if ((await clientOf(request)) !== row.owner) return fail(403, "not_owner");
  // 다시 그리기는 하루 몫(ai-quota.ts)이 막으므로 분당 요청 수 제한을 따로 두지 않는다(칸 그리기와 같다).
  if (again) return redraw(request, env, row, index);
  return method === "POST" ? draw(env, row, index) : upload(request, env, row, index);
}
