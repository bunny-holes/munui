// /api/*가 같이 쓰는 것. 길 찾기와 크기 제한은 Hono가, 입력 검사는 Valibot이 한다. 여기에는 무늬의 오류 모양
// (`{ error, code, params }`)을 거기에 잇는 것만 둔다. 거절은 어디서든 `throw refuse(…)`로 한다.
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { bodyLimit } from "hono/body-limit";
import type { Context } from "hono";
import * as v from "valibot";
import { clientHeader, isClientKey } from "../src/lib/entities/suggestion/lib/suggestion.util.js";
import type { Params } from "../src/lib/shared/i18n/lib/format.util.js";
import { isErrorCode, problem, type ErrorCode } from "../src/lib/shared/i18n/lib/problem.util.js";

/** 스톡 사진 제공처의 열쇠. `wrangler secret put`으로 넣고, 개발에서는 `.dev.vars`에 둔다. 없는 제공처는 쓰지 않는다. */
type PhotoKeys = {
  PIXABAY_KEY?: string;
  UNSPLASH_KEY?: string;
  PEXELS_KEY?: string;
  OPENVERSE_KEY?: string;
  VISITKOREA_KEY?: string;
};

export type App = { Bindings: Env & PhotoKeys };
/** 요청과 바인딩. 어느 길의 Context든 넘길 수 있게 쓰는 것만 받는다. */
export type Ctx = Pick<Context<App>, "req" | "env">;

/** 거절. 작업창은 code로 지금 언어의 문구를 보인다. */
export function refuse(
  status: 400 | 403 | 404 | 405 | 413 | 415 | 429 | 500 | 502,
  code: ErrorCode,
  params?: Params,
  headers?: Record<string, string>,
): HTTPException {
  return new HTTPException(status, {
    res: Response.json(problem(code, params), { status, headers }),
  });
}

/** 길은 맞지만 받지 않는 방법. 길의 마지막에 `all`로 둔다. */
export const only = (allow: string) => () => {
  throw refuse(405, "method_not_allowed", { allow }, { Allow: allow });
};

/** 다른 사이트의 페이지가 보내지 못하게 한다. CORS 헤더를 주지 않아 브라우저가 먼저 막고, 이것은 두 번째 확인이다. */
export const sameOrigin = (code: ErrorCode) =>
  createMiddleware<App>(async (c, next) => {
    const read = c.req.method === "GET" || c.req.method === "HEAD";
    if (!read && c.req.header("Origin") !== new URL(c.req.url).origin) throw refuse(403, code);
    await next();
  });

export const atMost = (maxSize: number, code: ErrorCode) =>
  bodyLimit({
    maxSize,
    onError: () => {
      throw refuse(413, code);
    },
  });

/** 너무 잦으면 막는다. IP는 세기만 하고 저장하지 않는다. */
export async function slowDown(c: Ctx, limit: RateLimit, code: ErrorCode): Promise<void> {
  const { success } = await limit.limit({ key: c.req.header("CF-Connecting-IP") ?? "unknown" });
  if (!success) throw refuse(429, code, undefined, { "Retry-After": "60" });
}

/** JSON 몸을 읽어 검사한다. 스키마의 오류 글이 오류 코드이고, 코드가 아니면(모양이 아예 틀리면) `unreadable`이다. */
export async function bodyOf<Schema extends v.GenericSchema>(
  c: Ctx,
  schema: Schema,
  unreadable: ErrorCode,
): Promise<v.InferOutput<Schema>> {
  if (!c.req.header("Content-Type")?.startsWith("application/json")) throw refuse(415, unreadable);
  const input = await c.req
    .text()
    .then(JSON.parse)
    .catch((error: unknown) => {
      throw error instanceof HTTPException ? error : refuse(400, unreadable);
    });
  const result = v.safeParse(schema, input);
  if (result.success) return result.output;
  const [issue] = result.issues;
  throw refuse(
    400,
    isErrorCode(issue.message) ? issue.message : unreadable,
    issue.type === "max_length" ? { max: Number(issue.requirement) } : undefined,
  );
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** 작업창 열쇠를 저장할 값(SHA-256)으로. 열쇠가 없거나 모양이 틀리면 null. */
export async function clientOf(c: Ctx): Promise<string | null> {
  const key = c.req.header(clientHeader);
  return isClientKey(key) ? sha256Hex(key) : null;
}
