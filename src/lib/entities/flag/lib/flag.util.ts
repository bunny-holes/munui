import { normalizeText, type FlagShape } from "#lib/entities/icon-set/index.js";
import { flagCodes, otherNames, ownNames, popularFlags } from "../model/flags.js";

/** Intl의 언어 이름. 중국어는 글자로 나눈 이름을 쓴다. */
const intlTag = (language: string) =>
  ({ "zh-hans": "zh-Hans", "zh-hant": "zh-Hant" })[language] ?? language;

const displays = new Map<string, Intl.DisplayNames>();
function display(language: string, style: "long" | "short"): Intl.DisplayNames {
  const key = `${language}/${style}`;
  let names = displays.get(key);
  if (!names) {
    names = new Intl.DisplayNames([intlTag(language), "en"], { type: "region", style });
    displays.set(key, names);
  }
  return names;
}

/** 긴 이름이 "홍콩(중국 특별행정구)"처럼 풀이까지 붙는 곳. 짧은 이름을 쓴다. */
const wordy = ["hk", "mo", "ps"];

/** Intl의 이름보다 흔히 부르는 이름이 따로 있는 곳. */
const everyday: Record<string, Record<string, string>> = { ko: { au: "호주" } };

/** 그 언어로 읽은 이름. 나라 이름은 Intl이 모든 언어로 알아 따로 싣지 않는다. */
export function flagName(code: string, language: string): string {
  const own = ownNames[code];
  if (own) return language === "ko" || language === "ja" ? own[language] : own.en;
  return (
    everyday[language]?.[code] ??
    display(language, wordy.includes(code) ? "short" : "long").of(code.toUpperCase()) ??
    code.toUpperCase()
  );
}

/** 검색어 앞뒤의 "국기"라는 낱말. "일본 국기", "flag of Japan"으로 쳐도 나라 이름으로 찾는다. */
const flagWord = /^flags? of (?:the )?|\s*(?:국기|깃발|flags?|国旗|國旗|旗)$/giu;

/**
 * 검색어가 바로 가리키는 국기. 나라 이름(그 언어, 영어)이나 다른 이름과 통째로 같을 때만이고, "국기"만 치면 흔히 쓰는 국기다. 어느 세트를 보고
 * 있든 격자 맨 앞에 끼우므로, 이름의 앞부분이나 두 글자 코드("in", "us")로는 찾지 않는다.
 */
export function flagsNamed(query: string, language: string): string[] {
  const text = normalizeText(query).trim();
  const squeeze = (value: string) => normalizeText(value).replaceAll(/\s+/g, "");
  if (/^(국기|国旗|國旗|flags)$/.test(text)) return popularFlags;
  const needle = squeeze(text.replaceAll(flagWord, ""));
  if (needle === "") return [];
  return flagCodes.filter(
    (code) =>
      [flagName(code, language), flagName(code, "en")].map(squeeze).includes(needle) ||
      aliasesOf(code).map(squeeze).includes(needle),
  );
}

/** 흔히 부르는 다른 이름들. */
export const aliasesOf = (code: string): string[] =>
  (otherNames[code] ?? "").split(",").filter((name) => name !== "");

/** 테두리 굵기: 긴 변의 1/64. 48pt에서 0.75pt다. */
const outlineShare = 1 / 64;

/**
 * 국기 원본을 모양대로 자른 SVG. 테두리는 검정을 옅게 겹쳐, 짙은 국기에서는 드러나지 않고 흰 국기에서만 가장자리가 보인다. 선은 안쪽에
 * 그려 크기가 바뀌지 않는다. 색을 적지 않은 도형은 검정으로 정해, 넣을 때의 아이콘 색을 따라가지 않게 한다.
 */
export function composeFlag(raw: string, shape: FlagShape, outline: boolean): string {
  const [, , width, height] = (/viewBox="([^"]+)"/.exec(raw)?.[1] ?? "0 0 512 512")
    .split(/\s+/)
    .map(Number);
  const inner = /<svg\b[^>]*>([\s\S]*)<\/svg>/i.exec(raw)?.[1] ?? "";
  const frame = (inset: number, paint: string) => {
    if (shape === "circle")
      return `<circle cx="${width / 2}" cy="${height / 2}" r="${width / 2 - inset}"${paint}/>`;
    const radius = shape === "rounded" ? ` rx="${Math.round(height * 0.14) - inset}"` : "";
    return `<rect x="${inset}" y="${inset}" width="${width - inset * 2}" height="${height - inset * 2}"${radius}${paint}/>`;
  };
  const line = Math.max(width, height) * outlineShare;
  const clip = `munui-flag-${shape}`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">`,
    `<defs><clipPath id="${clip}">${frame(0, "")}</clipPath></defs>`,
    `<g fill="#000" clip-path="url(#${clip})">${inner}</g>`,
    outline
      ? frame(
          line / 2,
          ` fill="none" stroke="#000000" stroke-opacity="0.16" stroke-width="${line}"`,
        )
      : "",
    "</svg>",
  ].join("");
}
