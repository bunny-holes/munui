import ko from "../messages/ko.js";
import { format, type Params } from "./format.util.js";

type CodeOf<Key> = Key extends `apiError.${infer Code}` ? Code : never;

/** Worker와 입력 검사가 돌려주는 오류 코드. 화면 글 `apiError.<코드>`가 그 문구다. */
export type ErrorCode = CodeOf<keyof typeof ko>;

/**
 * 거절한 까닭. `error`는 한국어 문구이고, 화면은 `code`로 지금 언어의 문구를 찾는다. `params`는 문구의 `{이름}`
 * 자리에 넣을 값이다. Worker의 오류 응답 몸이 이 모양이다.
 */
export interface Problem {
  error: string;
  code: ErrorCode;
  params?: Params;
}

/** 숫자 값은 그 언어의 자릿수 표기로 바꾼다(2000 → 2,000). */
export function localParams(params: Params, language: string): Params {
  return Object.fromEntries(
    Object.entries(params).map(([name, value]) => [
      name,
      typeof value === "number" ? value.toLocaleString(language) : value,
    ]),
  );
}

/** 코드로 거절한 까닭을 만든다. 한국어 문구는 화면 글 원본(messages/ko.ts)에서 온다. */
export function problem(code: ErrorCode, params?: Params): Problem {
  const error = format(ko[`apiError.${code}`], localParams(params ?? {}, "ko"));
  return params ? { error, code, params } : { error, code };
}

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === "string" && Object.hasOwn(ko, `apiError.${value}`);
}

/** Worker가 거절한 요청. 코드가 있으면 화면이 지금 언어로 옮기고, 없으면 `message`를 그대로 보인다. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode | null;
  readonly params: Params;

  constructor(message: string, status: number, code: ErrorCode | null = null, params: Params = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.params = params;
  }
}

/** 실패 응답을 ApiError로 읽는다. 몸에 `{ error, code }`가 없으면 `fallback (상태 코드)`다. */
export async function apiErrorOf(response: Response, fallback: string): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as Partial<
    Record<keyof Problem, unknown>
  > | null;
  const message = typeof body?.error === "string" ? body.error : `${fallback} (${response.status})`;
  const code = isErrorCode(body?.code) ? body.code : null;
  const params =
    typeof body?.params === "object" && body.params !== null ? (body.params as Params) : {};
  return new ApiError(message, response.status, code, params);
}
