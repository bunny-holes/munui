// AI 아이콘. 두 갈래가 있다.
// - 세트(만들기 탭): 주제 하나로 이름 8개와 그릴 것을 정하고(글 모델 한 번), 세트를 열고(그림 8장 몫), 칸마다 그림
//   제공자로 그린 원본 PNG를 R2에 둔다. 작업창이 원본을 다듬어(단색은 SVG로 따고, 컬러는 흰 바탕을 지워) 올리면 다시
//   검사해 저장하고, 공유 주소로 누구나 본다. 만든 작업창은 칸 하나를 새 seed로, 또는 이름을 바꿔 다시 그린다(1장).
// - 찾기(찾기 탭의 "AI로 그리기"): 검색어 하나로 안 4개를 seed만 바꿔 동시에 그리고, 끝나는 대로 한 줄씩 흘려보낸다
//   (NDJSON). 그림은 서버에 남지 않고 작업창이 다듬어 그 기기에만 둔다.
// 주제·검색어·이름은 먼저 Llama Guard로 거른다. 세트를 만든 작업창은 열쇠(SHA-256)로 알아본다. 한도는 모두 그림
// 장수로 센다(ai-quota.ts).
import {
  aiLimits,
  aiSetSize,
  aiSketchSize,
  checkAiDraft,
  checkName,
  checkStyle,
  checkTopic,
  cleanGlyphSvg,
  maxColorBytes,
  maxGlyphBytes,
  pngSize,
} from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import type { AiSet, AiSketchEvent, AiStyle } from "../src/lib/entities/ai-set/model/types.js";
import {
  describeQuery,
  imagePrompt,
  isSafe,
  planSet,
  planSubjects,
  runnerOf,
} from "./ai-models.js";
import { pictureProviderOf, pictureSize } from "./ai-provider.js";
import {
  dayOf,
  giveBack,
  keyOf,
  pictureCosts,
  quotaLeft,
  requesterOf,
  takePictures,
} from "./ai-quota.js";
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

/** AI가 답하지 않음. 까닭은 작업창에 보이지 않으므로 Worker 로그에 남긴다(주제와 검색어는 적지 않는다). */
const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));
/** Workers AI의 하루 무료분(10,000 neuron)을 다 썼다는 답. 다시 해도 되지 않으므로 "잠시 뒤에"가 아니라 오늘 몫이 끝났다고 알린다. */
const spent = (cause: unknown) => messageOf(cause).startsWith("4006");
const codeOf = (cause: unknown) => (spent(cause) ? "service_quota_exceeded" : "ai_busy");
const busy = (cause: unknown) => {
  console.error("ai_busy", messageOf(cause));
  return spent(cause)
    ? fail(429, codeOf(cause))
    : fail(503, codeOf(cause), undefined, { "Retry-After": "30" });
};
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

/** `POST /api/ai/sets`: 주제를 거르고 세트를 정한 뒤 그림 8장 몫을 쓰고 세트를 연다. 그림은 칸마다 따로 그린다. */
async function create(request: Request, env: Env): Promise<Response> {
  const owner = await clientOf(request);
  if (!owner) return fail(400, "client_key_missing");
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const draft = checkAiDraft(read.value);
  if (!draft.ok) return refused(400, draft);
  const limited = await tooOften(request, env);
  if (limited) return limited;

  const { topic, style } = draft.value;
  const ai = runnerOf(env);
  let plan: Awaited<ReturnType<typeof planSet>>;
  try {
    // 안전 검사와 세트 정하기를 같이 돌려 기다림을 줄인다. 걸리면 정한 것은 버린다.
    const [safe, planned] = await Promise.all([isSafe(ai, topic), planSet(ai, topic)]);
    if (!safe) return unsafe();
    plan = planned;
  } catch (error) {
    return busy(error);
  }

  const requester = requesterOf(request);
  const quota = await takePictures(env, requester, pictureCosts.set);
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
        JSON.stringify(plan.names),
        JSON.stringify(plan.subjects),
        plan.palette,
        newSeed(),
        owner,
      )
      .first<Row>();
    if (!row) throw new Error("세트를 저장하지 못했습니다.");
    return json(toSet(row, owner), 201);
  } catch {
    await giveBack(env, requester, pictureCosts.set);
    return fail(500, "set_not_saved");
  }
}

/** base64(머리 없이). 큰 그림도 인자 수 한도에 걸리지 않게 조각으로 옮긴다. */
function base64Of(bytes: Uint8Array): string {
  let text = "";
  for (let start = 0; start < bytes.length; start += 0x8000)
    text += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  return btoa(text);
}

/**
 * `POST /api/ai/sketches`: 찾기 탭의 "AI로 그리기". 검색어 하나를 거르고 영어 묘사로 옮긴 뒤(글 모델 한 번), 그림 4장
 * 몫을 쓰고 seed만 다른 안 4개를 동시에 그린다. 답은 NDJSON(`AiSketchEvent` 한 줄씩)이라 작업창은 다 그릴 때까지
 * 기다리지 않고 끝나는 대로 받는다. 그리지 못한 장은 몫을 되돌린다. 그림은 서버에 남기지 않는다.
 */
async function sketches(request: Request, env: Env): Promise<Response> {
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const body = (read.value ?? {}) as { query?: unknown; style?: unknown };
  const query = checkTopic(body.query);
  if (!query.ok) return refused(400, query);
  const style = checkStyle(body.style ?? "glyph");
  if (!style.ok) return refused(400, style);
  const limited = await tooOften(request, env);
  if (limited) return limited;

  const ai = runnerOf(env);
  let plan: Awaited<ReturnType<typeof describeQuery>>;
  try {
    const [safe, described] = await Promise.all([
      isSafe(ai, query.value),
      describeQuery(ai, query.value),
    ]);
    if (!safe) return unsafe();
    plan = described;
  } catch (error) {
    return busy(error);
  }

  const requester = requesterOf(request);
  const quota = await takePictures(env, requester, pictureCosts.sketch);
  if (!quota.ok) return refused(429, quota);

  const provider = pictureProviderOf(env);
  const prompt = imagePrompt(plan.subject, style.value, plan.palette);
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const writer = stream.writable.getWriter();
  const encoder = new TextEncoder();
  // 받는 쪽이 끊어도 쓰기 실패로 멈추지 않고 끝까지 돌아, 그리지 못한 장의 몫을 되돌린다.
  const send = (event: AiSketchEvent) =>
    writer.write(encoder.encode(`${JSON.stringify(event)}\n`)).catch(() => undefined);

  const work = (async () => {
    await send({ type: "plan", subject: plan.subject, count: aiSketchSize, left: quota.left });
    let failed = 0;
    await Promise.all(
      Array.from({ length: aiSketchSize }, async (_, index) => {
        let png: Uint8Array;
        try {
          png = await provider.draw({ prompt, seed: newSeed(), size: pictureSize });
        } catch (error) {
          console.error("ai_busy", messageOf(error));
          failed += 1;
          await send({ type: "failed", index, code: codeOf(error) });
          return;
        }
        await send({ type: "picture", index, png: base64Of(png) });
      }),
    );
    await giveBack(env, requester, failed);
    await send({ type: "done", left: (await quotaLeft(env, requester)).left });
  })();
  void work.catch(() => undefined).finally(() => writer.close().catch(() => undefined));

  return new Response(stream.readable, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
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
  } catch (error) {
    return busy(error);
  }
  await env.AI_ICONS.put(key, png, { httpMetadata: { contentType: "image/png" } });
  return new Response(png, { headers });
}

/** 칸 하나를 그 칸의 seed로 그린다. subject를 주면 그 묘사로 그린다(이름을 바꿔 다시 그릴 때). */
function drawCell(
  env: Env,
  row: Row,
  index: number,
  tries: number,
  subject = (JSON.parse(row.subjects) as string[])[index],
): Promise<Uint8Array> {
  return pictureProviderOf(env).draw({
    prompt: imagePrompt(subject, row.style, row.palette),
    seed: cellSeed(row.seed, tries),
    size: pictureSize,
  });
}

/** 다시 그리기 요청에 실린 새 이름. 몸이 없으면 이름을 그대로 둔다(null). */
async function renameOf(request: Request): Promise<{ name: string | null } | Response> {
  if (!request.headers.get("Content-Type")) return { name: null };
  const read = await readJson(request);
  if (read instanceof Response) return read;
  const raw = (read.value as { name?: unknown } | null)?.name;
  if (raw === undefined || raw === null) return { name: null };
  const name = checkName(raw);
  if (!name.ok) return refused(400, name);
  return { name: name.value };
}

/**
 * `POST …/icons/<n>/redraw`: 칸 하나를 새 seed로 다시 그린다. 몸에 `{ name }`을 실으면 칸 이름을 바꾸고 그 이름을
 * 주제 맥락의 영어 묘사로 옮겨(글 모델 한 번) 그린다. 그림 1장 몫을 쓰고, 원본을 바꾸고, 칸의 판을 올리고 다 됨 표시를
 * 지운다. 작업창이 받은 원본을 다듬어 다시 올린다(PUT). 그리다 실패하면 몫을 되돌리고 칸은 그대로 둔다. 새 판은
 * `X-Munui-Version` 머리에 싣는다.
 */
async function redraw(request: Request, env: Env, row: Row, index: number): Promise<Response> {
  const rename = await renameOf(request);
  if (rename instanceof Response) return rename;
  const names = JSON.parse(row.names) as string[];
  const subjects = JSON.parse(row.subjects) as string[];
  if (rename.name !== null && rename.name !== names[index]) {
    const limited = await tooOften(request, env);
    if (limited) return limited;
    const ai = runnerOf(env);
    try {
      const [safe, plan] = await Promise.all([
        isSafe(ai, `${row.topic}\n${rename.name}`),
        planSubjects(ai, row.topic, [rename.name]),
      ]);
      if (!safe) return unsafe();
      names[index] = rename.name;
      subjects[index] = plan.subjects[0];
    } catch (error) {
      return busy(error);
    }
  }

  const requester = requesterOf(request);
  const quota = await takePictures(env, requester, pictureCosts.redraw);
  if (!quota.ok) return refused(429, quota);
  const tries = triesOf(row)[index] + 1;
  let png: Uint8Array;
  try {
    png = await drawCell(env, row, index, tries, subjects[index]);
  } catch (error) {
    await giveBack(env, requester, pictureCosts.redraw);
    return busy(error);
  }
  await env.AI_ICONS.put(objectKey(row.id, index, "raw"), png, {
    httpMetadata: { contentType: "image/png" },
  });
  await env.DB.prepare(
    `UPDATE ai_sets SET tries = json_set(tries, ?1, ?2), ready = ready & ~?3, names = ?5,
       subjects = ?6
     WHERE id = ?4`,
  )
    .bind(`$[${index}]`, tries, 1 << index, row.id, JSON.stringify(names), JSON.stringify(subjects))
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
  if (pathname === "/api/ai/sketches" || pathname === "/api/ai/sets") {
    if (method !== "POST") return methods("POST");
    const blocked = foreign(request);
    if (blocked) return blocked;
    return pathname === "/api/ai/sketches" ? sketches(request, env) : create(request, env);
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
  // 다시 그리기는 하루 몫(ai-quota.ts)이 막으므로 분당 요청 수 제한을 따로 두지 않는다(칸 그리기와 같다). 이름을 바꿔
  // 글 모델을 부를 때만 센다.
  if (again) return redraw(request, env, row, index);
  return method === "POST" ? draw(env, row, index) : upload(request, env, row, index);
}
