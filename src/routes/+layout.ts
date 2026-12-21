import { preferredLanguage, setLocale } from "#lib/shared/i18n/index.js";

// 작업창은 PowerPoint 안의 브라우저에서만 돈다. 정적 파일 한 벌로 내고 그리기는 모두 브라우저가 한다.
export const prerender = true;
export const ssr = false;

/** 그리기 전에 사용자의 언어(주소의 ?lang=, 없으면 브라우저 언어)로 화면 글을 받아 둔다. */
export async function load(): Promise<void> {
  if (typeof location !== "undefined") await setLocale(preferredLanguage());
}
