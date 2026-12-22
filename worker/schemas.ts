// 받는 JSON의 모양. 오류 글은 오류 코드(messages의 `apiError.<코드>`)다. 글자 수 한도는 화면의 maxlength, D1의 CHECK와
// 같은 값을 쓴다.
import * as v from "valibot";
import {
  photoKinds,
  photoOrientations,
  photoQueryMax,
  photoSources,
} from "../src/lib/entities/photo/lib/photo.util.js";
import { suggestionLimits } from "../src/lib/entities/suggestion/lib/suggestion.util.js";
import type { ErrorCode } from "../src/lib/shared/i18n/lib/problem.util.js";

const text = (max: number, unreadable: ErrorCode, tooLong: ErrorCode) =>
  v.pipe(v.string(unreadable), v.trim(), v.maxLength(max, tooLong));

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

/** 사진 찾기의 조건. 틀린 값은 거절하지 않고 기본값으로 읽는다. 같은 검색이 캐시에서 만나게 검색어를 고르게 한다. */
export const photoQuery = v.object({
  q: v.pipe(
    v.optional(v.string(), ""),
    v.transform((text) => text.trim().replace(/\s+/g, " ").toLowerCase().slice(0, photoQueryMax)),
  ),
  kind: v.fallback(v.picklist(photoKinds), "photo"),
  orientation: v.fallback(v.picklist(photoOrientations), "any"),
  lang: v.fallback(
    v.pipe(
      v.string(),
      v.regex(/^[a-z]{2}(-|$)/i),
      v.transform((tag) => tag.slice(0, 2).toLowerCase()),
    ),
    "en",
  ),
  page: v.fallback(
    v.pipe(v.string(), v.toNumber(), v.safeInteger(), v.minValue(1), v.maxValue(50)),
    1,
  ),
});

/** 사진 하나의 주소. */
export const photoFile = v.object({
  source: v.picklist(photoSources),
  id: v.pipe(v.string(), v.regex(/^(\d{1,12}|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/)),
});
