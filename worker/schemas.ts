// 받는 JSON의 모양. 오류 글은 오류 코드(messages의 `apiError.<코드>`)다. 글자 수 한도는 화면의 maxlength, D1의 CHECK와
// 같은 값을 쓴다.
import * as v from "valibot";
import {
  isPhotoId,
  photoKinds,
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

const searchText = v.pipe(
  v.optional(v.string(), ""),
  v.transform((text) =>
    text
      .replace(/[\s,、，]+/g, " ")
      .trim()
      .toLowerCase()
      .slice(0, photoQueryMax),
  ),
);

/** 사진 찾기의 조건. 틀린 값은 거절하지 않고 기본값으로 읽는다. 같은 검색이 캐시에서 만나게 검색어를 고르게 한다. */
export const photoQuery = v.object({
  q: searchText,
  /** 화면이 뜻 표로 옮긴 영어 검색어. 옮기지 못했으면 빈 글이다. */
  en: searchText,
  kind: v.fallback(v.picklist(photoKinds), "photo"),
  source: v.fallback(v.nullable(v.picklist(photoSources)), null),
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
  id: v.pipe(v.string(), v.check(isPhotoId)),
});

/** Unsplash가 그림 주소에 붙여 둔 표시. 모양이 다르면 없는 것으로 읽는다. */
export const photoMark = v.fallback(
  v.optional(v.pipe(v.string(), v.regex(/^[\w=-]{1,300}$/))),
  undefined,
);
