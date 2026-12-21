// 국기 세트의 이름(ISO 3166 두 글자 나라 코드)에 언어마다 나라 이름을 검색어로 붙인다. Intl이 아는 이름을 써서 모델로
// 만들지 않아도 모든 언어에서 나라 이름으로 찾는다.
import { addLocal, type LocalEntry } from "./borrow.ts";

const english = new Intl.DisplayNames(["en"], { type: "region" });

/** "국기"라는 낱말. 없는 언어는 나라 이름만 붙인다. */
const flagWord: Record<string, string> = {
  ko: "국기",
  ja: "国旗",
  "zh-hans": "国旗",
  "zh-hant": "國旗",
};

/** Intl이 아는 언어 이름. 중국어는 글자로 나눈 이름을 Intl의 이름으로 바꾼다. */
const intlTag = (language: string) =>
  ({ "zh-hans": "zh-Hans", "zh-hant": "zh-Hant" })[language] ?? language;

/**
 * `kr` → ko `["대한민국", "국기"]`, ja `["韓国", "国旗"]`…, tags `["south korea", "flag"]`. 나라 코드가 아닌 이름은
 * 그대로 둔다.
 */
export function nameFlags(
  icons: LocalEntry[],
  languages: readonly string[] = ["ko"],
): LocalEntry[] {
  const names = languages
    .filter((language) => language !== "en")
    .map((language) => ({
      language,
      display: new Intl.DisplayNames([intlTag(language)], { type: "region", fallback: "none" }),
    }));
  for (const icon of icons) {
    if (!/^[a-z]{2}$/.test(icon.name)) continue;
    const code = icon.name.toUpperCase();
    const en = english.of(code);
    if (!en || en === code) continue;
    for (const { language, display } of names) {
      const name = display.of(code);
      if (!name || name === code) continue;
      addLocal(icon, language, flagWord[language] ? [name, flagWord[language]] : [name]);
    }
    icon.tags = [...new Set([...icon.tags, en.toLowerCase(), "flag"])];
  }
  return icons;
}
