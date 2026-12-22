// 받는 JSON의 모양. 오류 글은 오류 코드(messages의 `apiError.<코드>`)다. 글자 수 한도는 화면의 maxlength, D1의 CHECK와
// 같은 값을 쓴다.
import * as v from "valibot";
import { aiLimits, aiStyles } from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import { suggestionLimits } from "../src/lib/entities/suggestion/lib/suggestion.util.js";
import type { ErrorCode } from "../src/lib/shared/i18n/lib/problem.util.js";

const text = (max: number, unreadable: ErrorCode, tooLong: ErrorCode) =>
  v.pipe(v.string(unreadable), v.trim(), v.maxLength(max, tooLong));

/** 한 줄 글: 앞뒤 공백을 지우고 겹친 공백을 하나로 줄인다. */
const line = (max: number, empty: ErrorCode, tooLong: ErrorCode) =>
  v.pipe(
    v.string(empty),
    v.transform((value) => value.trim().replace(/\s+/g, " ")),
    v.minLength(1, empty),
    v.maxLength(max, tooLong),
  );

const topic = line(aiLimits.topic, "topic_empty", "topic_too_long");
const style = v.picklist(aiStyles, "style_invalid" satisfies ErrorCode);

/** AI 세트 만들기. 이름 8개는 Worker가 주제로 정한다. */
export const setInput = v.object({ topic, style });
export const sketchInput = v.object({ query: topic, style: v.optional(style, "glyph") });
/** 이름이 없으면 그대로 다시 그린다. */
export const redrawInput = v.object({
  name: v.nullish(line(aiLimits.name, "name_empty", "name_too_long")),
});
export const reportInput = v.object({
  reason: v.nullish(text(aiLimits.reason, "reason_unreadable", "reason_too_long")),
});

export const suggestionInput = v.object({
  body: v.pipe(
    text(suggestionLimits.body, "body_empty", "body_too_long"),
    v.minLength(1, "body_empty" satisfies ErrorCode),
  ),
  name: v.pipe(
    v.optional(text(suggestionLimits.name, "name_unreadable", "name_too_long"), ""),
    v.transform((name) => name || null),
  ),
  visibility: v.picklist(["public", "private"], "visibility_invalid" satisfies ErrorCode),
});

/** 목록의 `before`. 양의 정수가 아니면 처음 쪽(null)이다. */
export const pageCursor = v.fallback(
  v.nullable(v.pipe(v.string(), v.toNumber(), v.safeInteger(), v.minValue(1))),
  null,
);
