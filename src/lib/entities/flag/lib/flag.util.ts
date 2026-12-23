import { normalizeText } from "#lib/entities/icon-set/index.js";
import { flagCodes, flagsIn, otherNames, ownNames, popularFlags } from "../model/flags.js";
import type { FlagLook, FlagRegion, FlagShape } from "../model/types.js";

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

/** 그 언어의 이름 차례로 놓은 한 대륙의 국기. 국제기구는 정한 차례를 지킨다. */
export function flagsOf(region: FlagRegion, language: string): string[] {
  if (region === "world") return flagsIn.world;
  const { compare } = new Intl.Collator(intlTag(language));
  return [...flagsIn[region]].sort((a, b) => compare(flagName(a, language), flagName(b, language)));
}

/** 맨 앞에 보일 국기: 최근 넣은 것, 그다음 흔히 쓰는 것. */
export function frequentFlags(recent: readonly string[], limit = popularFlags.length): string[] {
  const known = recent.filter((code) => flagCodes.includes(code));
  return [...new Set([...known, ...popularFlags])].slice(0, limit);
}

/** 검색어 앞뒤의 "국기"라는 낱말. "일본 국기", "flag of Japan"으로 쳐도 나라 이름으로 찾는다. */
const flagWord = /^flags? of (?:the )?|\s*(?:국기|깃발|flags?|国旗|國旗|旗)$/giu;

/** 나라 이름(그 언어, 영어), 다른 이름, 두 글자 코드로 찾는다. 이름이 검색어로 시작하는 것이 앞이다. */
export function searchFlags(query: string, language: string): string[] {
  const text = normalizeText(query).trim();
  const wanted = text.replaceAll(flagWord, "") || text;
  const squeeze = (value: string) => normalizeText(value).replaceAll(/\s+/g, "");
  const needle = squeeze(wanted);
  if (needle === "") return [];
  const ranked = flagCodes.flatMap((code) => {
    const names = [flagName(code, language), flagName(code, "en")].map(squeeze);
    const words = normalizeText(otherNames[code] ?? "").split(" ");
    const others = words.join("");
    if (code === needle || names.includes(needle) || words.includes(needle))
      return [{ code, rank: 0 }];
    if (names.some((name) => name.startsWith(needle))) return [{ code, rank: 1 }];
    if (names.some((name) => name.includes(needle)) || others.includes(needle))
      return [{ code, rank: 2 }];
    return [];
  });
  return ranked.sort((a, b) => a.rank - b.rank).map(({ code }) => code);
}

export const ratioOf = (shape: FlagShape): "1x1" | "4x3" =>
  shape === "circle" || shape === "square" ? "1x1" : "4x3";

/** 국기 그림의 주소. 작업창과 같은 곳에 `vp run sets`가 둔다. */
export const flagUrl = (code: string, shape: FlagShape): string =>
  `sets/flags/${ratioOf(shape)}/${code}.svg`;

/** 테두리 굵기: 긴 변의 1/64. 48pt에서 0.75pt다. */
const outlineShare = 1 / 64;

/**
 * 국기 원본을 모양대로 잘라 슬라이드에 넣을 SVG를 만든다. 테두리는 검정을 옅게 겹쳐, 짙은 국기에서는 드러나지 않고 흰
 * 국기에서만 가장자리가 보인다. 선은 안쪽에 그려 크기가 바뀌지 않는다.
 */
export function composeFlag(raw: string, { shape, outline, size }: FlagLook): string {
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
  const scale = size / Math.max(width, height);
  const clip = "munui-flag";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${round(width * scale)}" height="${round(height * scale)}" viewBox="0 0 ${width} ${height}">`,
    `<defs><clipPath id="${clip}">${frame(0, "")}</clipPath></defs>`,
    `<g clip-path="url(#${clip})">${inner}</g>`,
    outline
      ? frame(
          line / 2,
          ` fill="none" stroke="#000000" stroke-opacity="0.16" stroke-width="${line}"`,
        )
      : "",
    "</svg>",
  ].join("");
}

const round = (value: number) => Math.round(value * 1000) / 1000;
