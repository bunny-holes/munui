// 뜻 표(`vp run sets`가 만든 것). 요청마다 읽지 않게 Worker가 뜰 때 한 번 편다.
import ja from "../static/sets/meaning/ja.json";
import ko from "../static/sets/meaning/ko.json";
import { meaningOf, readingOf, type Meaning } from "../src/lib/shared/meaning/lib/meaning.util.js";

export const meanings: Partial<Record<string, Meaning>> = {
  ko: meaningOf(Object.entries(ko as Record<string, string[]>)),
  ja: meaningOf(Object.entries(ja as Record<string, string[]>)),
};

/**
 * AI 앱이 보낸 검색어를 읽을 언어. 사용자의 언어를 알 수 없으므로 글자만 본다. 한자로만 쓴 말("公園")은 표가 있는 일본어로 읽는다.
 */
export const spokenIn = (q: string): string =>
  readingOf(q, /\p{Script=Han}/u.test(q) ? "ja" : "en");
