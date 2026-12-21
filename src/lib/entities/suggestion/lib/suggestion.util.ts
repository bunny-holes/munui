import { problem, type Problem } from "../../../shared/i18n/lib/problem.util.js";
import type { SuggestionDraft, Visibility } from "../model/types.js";

/** 글자 수 한도. 화면의 maxlength와 Worker의 검사, D1의 CHECK가 같은 값을 쓴다. */
export const suggestionLimits = { body: 2000, name: 40 } as const;

/** 한 번에 받는 공개 건의 수. */
export const suggestionPageSize = 20;

const visibilities: readonly Visibility[] = ["public", "private"];

/** 저장할 수 있게 다듬은 건의. 이름이 비었으면 null이다. */
export interface CleanDraft {
  body: string;
  name: string | null;
  visibility: Visibility;
}

export type DraftCheck = { ok: true; draft: CleanDraft } | ({ ok: false } & Problem);

const refuse = (...args: Parameters<typeof problem>): { ok: false } & Problem => ({
  ok: false,
  ...problem(...args),
});

/** 받은 JSON을 건의로 읽는다. 앞뒤 공백을 지우고, 틀리면 보낸 사람에게 보일 까닭을 준다. */
export function checkDraft(input: unknown): DraftCheck {
  if (typeof input !== "object" || input === null) return refuse("suggestion_unreadable");
  const { body, name, visibility } = input as Partial<Record<keyof SuggestionDraft, unknown>>;
  if (typeof body !== "string" || !body.trim()) return refuse("body_empty");
  if (body.trim().length > suggestionLimits.body)
    return refuse("body_too_long", { max: suggestionLimits.body });
  if (name !== undefined && typeof name !== "string") return refuse("name_unreadable");
  if ((name ?? "").trim().length > suggestionLimits.name)
    return refuse("name_too_long", { max: suggestionLimits.name });
  if (!visibilities.includes(visibility as Visibility)) return refuse("visibility_invalid");
  return {
    ok: true,
    draft: { body: body.trim(), name: name?.trim() || null, visibility: visibility as Visibility },
  };
}

/** 작업창 열쇠를 싣는 요청 헤더. */
export const clientHeader = "X-Munui-Client";

/** 작업창 열쇠의 모양: crypto.randomUUID()가 만드는 것. 다른 값은 열쇠로 보지 않는다. */
export function isClientKey(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)
  );
}

/** 한 번에 돌려주는 내 건의 수. */
export const mySuggestionLimit = 50;

/** `before` 검색 값을 읽는다. 양의 정수가 아니면 처음 쪽(null)이다. */
export function pageCursor(value: string | null): number | null {
  if (!value || !/^[1-9]\d{0,15}$/.test(value)) return null;
  return Number(value);
}
