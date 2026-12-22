// 뜻 표(`vp run sets`가 만든 것). 요청마다 읽지 않게 Worker가 뜰 때 한 번 편다.
import ja from "../static/sets/meaning/ja.json";
import ko from "../static/sets/meaning/ko.json";
import { meaningOf, type Meaning } from "../src/lib/shared/meaning/lib/meaning.util.js";

export const meanings: Partial<Record<string, Meaning>> = {
  ko: meaningOf(Object.entries(ko as Record<string, string[]>)),
  ja: meaningOf(Object.entries(ja as Record<string, string[]>)),
};
