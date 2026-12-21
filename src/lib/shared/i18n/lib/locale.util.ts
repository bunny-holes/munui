/**
 * Office가 표시 언어로 지원하는 언어(Microsoft 365 언어 팩). 작업창은 이 언어들의 검색어와 화면 글을 받을 수 있게
 * 짜여 있다. 검색어 파일과 화면 번역이 없는 언어는 영어로 떨어진다.
 */
export const officeLanguages = [
  "ar-SA",
  "bg-BG",
  "ca-ES",
  "cs-CZ",
  "da-DK",
  "de-DE",
  "el-GR",
  "en-US",
  "es-ES",
  "et-EE",
  "eu-ES",
  "fi-FI",
  "fr-FR",
  "gl-ES",
  "he-IL",
  "hi-IN",
  "hr-HR",
  "hu-HU",
  "id-ID",
  "it-IT",
  "ja-JP",
  "kk-KZ",
  "ko-KR",
  "lt-LT",
  "lv-LV",
  "ms-MY",
  "nb-NO",
  "nl-NL",
  "pl-PL",
  "pt-BR",
  "pt-PT",
  "ro-RO",
  "ru-RU",
  "sk-SK",
  "sl-SI",
  "sr-Latn-RS",
  "sv-SE",
  "th-TH",
  "tr-TR",
  "uk-UA",
  "vi-VN",
  "zh-CN",
  "zh-TW",
] as const;

/** 오른쪽에서 왼쪽으로 쓰는 언어. 화면을 이 언어로 보일 때 문서에 dir="rtl"을 단다. */
const rtl = new Set(["ar", "he", "fa", "ur"]);

/**
 * 언어 태그(`ja-JP`, `zh-Hant-TW`, `pt_BR`)를 무늬가 쓰는 언어 이름으로 줄인다. 검색어 파일 이름과 화면 번역 이름이
 * 이것이다. 대부분 앞 낱말(`ja`)이고, 중국어는 글자로 나눈다(`zh-hans` 간체, `zh-hant` 번체). 노르웨이어는 `nb`로 모은다.
 */
export function languageOf(tag: string): string {
  const parts = tag.trim().toLowerCase().replaceAll("_", "-").split("-");
  const [primary] = parts;
  if (!primary) return "en";
  if (primary === "zh") {
    if (parts.includes("hant") || parts.some((part) => ["tw", "hk", "mo"].includes(part)))
      return "zh-hant";
    return "zh-hans";
  }
  if (primary === "no" || primary === "nn") return "nb";
  return primary;
}

/** Office 표시 언어를 무늬 언어 이름으로 줄인 목록(겹침 없이). 검색어 만들기가 `--all`일 때 차례로 돈다. */
export const languages: readonly string[] = [...new Set(officeLanguages.map(languageOf))];

export function isRtl(language: string): boolean {
  return rtl.has(languageOf(language));
}
