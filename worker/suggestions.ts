// 건의를 D1에 넣고, 공개 건의를 새것부터 내준다. 비공개 건의는 공개 목록에 싣지 않고, 보낸 작업창의 열쇠로
// 부를 때(내 건의)만 그 작업창에 돌려준다. 열쇠는 SHA-256으로만 저장해 저장소가 새도 열쇠를 알 수 없다.
import {
  checkDraft,
  clientHeader,
  isClientKey,
  mySuggestionLimit,
  pageCursor,
  suggestionPageSize,
} from "../src/lib/entities/suggestion/lib/suggestion.util.js";
import { problem, type ErrorCode, type Problem } from "../src/lib/shared/i18n/lib/problem.util.js";
import type { Params } from "../src/lib/shared/i18n/lib/format.util.js";
import type {
  MySuggestion,
  MySuggestionList,
  SentSuggestion,
  Suggestion,
  SuggestionPage,
} from "../src/lib/entities/suggestion/model/types.js";

interface Row {
  id: number;
  body: string;
  name: string | null;
  created_at: string;
  answer: string | null;
  answered_at: string | null;
  visibility: "public" | "private";
}

const columns = "id, body, name, created_at, answer, answered_at, visibility";

/** 받는 JSON의 크기 한도. 글자 한도(2,000자)를 UTF-8로 담고도 넉넉하다. */
const maxBytes = 16 * 1024;

function toSuggestion(row: Row): Suggestion {
  return {
    id: row.id,
    body: row.body,
    name: row.name,
    createdAt: row.created_at,
    answer: row.answer,
    answeredAt: row.answered_at,
  };
}

function toMine(row: Row): MySuggestion {
  return { ...toSuggestion(row), visibility: row.visibility };
}

/** 요청의 작업창 열쇠를 저장할 값(SHA-256 16진수)으로. 열쇠가 없거나 모양이 틀리면 null. AI 세트도 쓴다. */
export async function clientOf(request: Request): Promise<string | null> {
  const key = request.headers.get(clientHeader);
  if (!isClientKey(key)) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

/** 오류 응답. 몸은 `{ error, code, params }`이고, 작업창은 code로 지금 언어의 문구를 보인다. */
export function fail(
  status: number,
  code: ErrorCode,
  params?: Params,
  headers: Record<string, string> = {},
): Response {
  return json(problem(code, params), status, headers);
}

/** 검사가 준 까닭(Problem)을 오류 응답으로. */
export function refused(status: number, { error, code, params }: Problem): Response {
  return json(params ? { error, code, params } : { error, code }, status);
}

async function list(request: Request, env: Env): Promise<Response> {
  const before = pageCursor(new URL(request.url).searchParams.get("before"));
  const { results } = await env.DB.prepare(
    `SELECT ${columns} FROM suggestions
     WHERE visibility = 'public' AND (?1 IS NULL OR id < ?1)
     ORDER BY id DESC LIMIT ?2`,
  )
    .bind(before, suggestionPageSize + 1)
    .run<Row>();
  const items = results.slice(0, suggestionPageSize).map(toSuggestion);
  const page: SuggestionPage = {
    items,
    next: results.length > suggestionPageSize ? items[items.length - 1].id : null,
  };
  return json(page);
}

async function create(request: Request, env: Env): Promise<Response> {
  // 다른 사이트의 페이지가 보내지 못하게 한다. JSON 요청이라 브라우저는 다른 출처에서 먼저 묻고(preflight), 여기는
  // CORS 헤더를 주지 않으니 거기서 막힌다. Origin은 그 밖의 경우를 위한 두 번째 확인이다.
  if (request.headers.get("Origin") !== new URL(request.url).origin)
    return fail(403, "suggestion_origin");
  if (!request.headers.get("Content-Type")?.startsWith("application/json"))
    return fail(415, "suggestion_unreadable");
  if (Number(request.headers.get("Content-Length") ?? 0) > maxBytes)
    return fail(413, "suggestion_too_long");

  // IP는 이 요청을 세는 데만 쓰고 저장하지 않는다.
  const { success } = await env.SUGGEST_LIMIT.limit({
    key: request.headers.get("CF-Connecting-IP") ?? "unknown",
  });
  if (!success) return fail(429, "suggestion_too_often", undefined, { "Retry-After": "60" });

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) return fail(413, "suggestion_too_long");
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return fail(400, "suggestion_unreadable");
  }
  const check = checkDraft(input);
  if (!check.ok) return refused(400, check);

  const { body, name, visibility } = check.draft;
  const client = await clientOf(request);
  const row = await env.DB.prepare(
    `INSERT INTO suggestions (body, name, visibility, client) VALUES (?1, ?2, ?3, ?4)
     RETURNING ${columns}`,
  )
    .bind(body, name, visibility, client)
    .first<Row>();
  if (!row) return fail(500, "suggestion_not_saved");
  const sent: SentSuggestion = {
    visibility,
    suggestion: visibility === "public" ? toSuggestion(row) : null,
    mine: client ? toMine(row) : null,
  };
  return json(sent, 201);
}

/** `GET /api/suggestions/mine`: 이 작업창 열쇠로 보낸 건의를 공개·비공개 모두 답과 함께 새것부터. */
export async function handleMine(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD")
    return fail(405, "method_not_allowed", { allow: "GET" }, { Allow: "GET" });
  const client = await clientOf(request);
  if (!client) return fail(400, "client_key_missing");
  const { results } = await env.DB.prepare(
    `SELECT ${columns} FROM suggestions WHERE client = ?1 ORDER BY id DESC LIMIT ?2`,
  )
    .bind(client, mySuggestionLimit)
    .run<Row>();
  const mine: MySuggestionList = { items: results.map(toMine) };
  return json(mine);
}

/** `/api/suggestions`: GET은 공개 건의 한 쪽, POST는 건의 보내기다. */
export function handleSuggestions(request: Request, env: Env): Promise<Response> {
  if (request.method === "GET" || request.method === "HEAD") return list(request, env);
  if (request.method === "POST") return create(request, env);
  return Promise.resolve(
    fail(405, "method_not_allowed", { allow: "GET, POST" }, { Allow: "GET, POST" }),
  );
}
