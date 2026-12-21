import { format, splitAt, type Params } from "../lib/format.util.js";
import { isRtl, languageOf } from "../lib/locale.util.js";
import { ApiError, localParams } from "../lib/problem.util.js";
import en from "../messages/en.js";
import ko from "../messages/ko.js";
import type { MessageKey, PartialMessages } from "./messages.js";

/**
 * 한국어와 영어 말고는 그 언어를 쓸 때만 받는다. 언어가 늘어도 작업창이 처음 받는 크기는 그대로다. 파일 이름(확장자
 * 뺀 것)이 언어 이름(`languageOf`)이다.
 */
const loaders: Record<string, () => Promise<{ default: PartialMessages }>> = Object.fromEntries(
  Object.entries(
    import.meta.glob<{ default: PartialMessages }>([
      "../messages/*.ts",
      "!../messages/ko.ts",
      "!../messages/en.ts",
    ]),
  ).map(([path, load]) => [path.slice(path.lastIndexOf("/") + 1, -".ts".length), load]),
);

/** 화면 글이 있는 언어. */
export const uiLanguages: readonly string[] = ["ko", "en", ...Object.keys(loaders)];

/**
 * 지금 언어. `wanted`는 사용자가 쓰는 언어로 검색어를 받는 데 쓰고, `language`는 화면 글의 언어다(번역이 없으면 en).
 * 처음에는 한국어 원본이다. 화면을 그리기 전에 `setLocale`이 사용자의 언어로 바꾼다.
 */
class Locale {
  wanted = $state("ko");
  language = $state("ko");
  messages = $state.raw<PartialMessages>(ko);
  readonly dir = $derived<"ltr" | "rtl">(isRtl(this.language) ? "rtl" : "ltr");
}

export const locale = new Locale();

/** 화면 글 한 줄. 지금 언어에 없으면 영어, 그것도 없으면 한국어 원본이다. */
export function t(key: MessageKey, params?: Params): string {
  return format(locale.messages[key] ?? en[key] ?? ko[key], params);
}

/**
 * 세트 정의처럼 한국어로 적힌 이름을 지금 언어로 바꾼다. 한국어면 `fallback`(원래 이름) 그대로, 다른 언어면 그 언어나
 * 영어의 `key`를 찾고 없으면 `fallback`이다.
 */
export function tOr(key: string, fallback: string): string {
  if (locale.language === "ko") return locale.messages[key] ?? fallback;
  return locale.messages[key] ?? (en as PartialMessages)[key] ?? fallback;
}

/** 화면 글을 `{name}` 자리 앞뒤로 나눈다. 그 자리를 굵게 그릴 때 쓴다. */
export function tSplit(key: MessageKey, name: string, params?: Params): [string, string] {
  return splitAt(locale.messages[key] ?? en[key] ?? ko[key], name, params);
}

/**
 * 실패한 까닭을 지금 언어로. Worker가 오류 코드를 주었으면 그 문구, 아니면 Error의 글, 그것도 없으면 `fallback`이다.
 */
export function tError(error: unknown, fallback: MessageKey): string {
  if (error instanceof ApiError && error.code)
    return t(`apiError.${error.code}`, localParams(error.params, locale.language));
  if (error instanceof Error && error.message) return error.message;
  return t(fallback);
}

/** 숫자를 지금 언어의 자릿수 표기로. */
export function formatNumber(value: number): string {
  return value.toLocaleString(locale.language);
}

async function messagesOf(language: string): Promise<[string, PartialMessages]> {
  if (language === "ko") return ["ko", ko];
  const load = loaders[language];
  if (!load) return ["en", en];
  try {
    return [language, (await load()).default];
  } catch {
    // 받지 못하면 이번에는 영어로 보인다.
    return ["en", en];
  }
}

let latest = 0;

/** 언어를 바꾼다. 화면 글이 없는 언어는 화면만 영어로 보이고 검색어는 그 언어로 받는다. 문서의 lang과 dir도 맞춘다. */
export async function setLocale(tag: string): Promise<void> {
  const wanted = languageOf(tag);
  const ticket = ++latest;
  const [language, messages] = await messagesOf(wanted);
  // 늦게 온 앞 요청이 뒤 요청을 덮지 않게 한다.
  if (ticket !== latest) return;
  locale.wanted = wanted;
  locale.language = language;
  locale.messages = messages;
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
    document.documentElement.dir = locale.dir;
  }
}

/** 주소의 `?lang=`, 없으면 브라우저 언어. Office 안에서는 표시 언어가 오면 그것으로 다시 바꾼다. */
export function preferredLanguage(): string {
  const asked = new URLSearchParams(location.search).get("lang");
  return asked || navigator.languages?.[0] || navigator.language || "en";
}
