// 받는 JSON의 모양. 오류 글은 오류 코드(messages의 `apiError.<코드>`)다. 글자 수 한도는 화면의 maxlength, D1의 CHECK와
// 같은 값을 쓴다.
import * as z from "zod";
import { aiLimits, aiStyles } from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import { suggestionLimits } from "../src/lib/entities/suggestion/lib/suggestion.util.js";
import type { ErrorCode } from "../src/lib/shared/i18n/lib/problem.util.js";

const text = (max: number, unreadable: ErrorCode, tooLong: ErrorCode) =>
  z.string(unreadable).trim().max(max, tooLong);

/** 한 줄 글: 앞뒤 공백을 지우고 겹친 공백을 하나로 줄인다. */
const line = (max: number, empty: ErrorCode, tooLong: ErrorCode) =>
  z
    .string(empty)
    .overwrite((value) => value.trim().replace(/\s+/g, " "))
    .min(1, empty)
    .max(max, tooLong);

const topic = line(aiLimits.topic, "topic_empty", "topic_too_long");
const style = z.enum(aiStyles, "style_invalid" satisfies ErrorCode);

/** AI 세트 만들기. 이름 8개는 Worker가 주제로 정한다. */
export const setInput = z.object({ topic, style });
export const sketchInput = z.object({ query: topic, style: style.default("glyph") });
/** 이름이 없으면 그대로 다시 그린다. */
export const redrawInput = z.object({
  name: line(aiLimits.name, "name_empty", "name_too_long").nullish(),
});
export const reportInput = z.object({
  reason: text(aiLimits.reason, "reason_unreadable", "reason_too_long").nullish(),
});

export const suggestionInput = z.object({
  body: text(suggestionLimits.body, "body_empty", "body_too_long").min(
    1,
    "body_empty" satisfies ErrorCode,
  ),
  name: text(suggestionLimits.name, "name_unreadable", "name_too_long")
    .optional()
    .transform((name) => name || null),
  visibility: z.enum(["public", "private"], "visibility_invalid" satisfies ErrorCode),
});

/** 목록의 `before`. 양의 정수가 아니면 처음 쪽(null)이다. */
export const pageCursor = z.coerce.number().int().positive().nullable().catch(null);
