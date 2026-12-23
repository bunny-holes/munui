// 국기 세트의 목록과 그림을 Flag Icons 원본에서 만든다. 그림은 모양마다 잘라 `sets/flags/<모양>/<코드>.svg`로 하나씩 낸다. 원본이 4MB가 넘어,
// 보이는 국기만 받게 파일로 나눈다. 나라 이름은 Intl이 알아 모델로 만들지 않아도 모든 언어에서 찾는다.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  aliasesOf,
  composeFlag,
  flagCodes,
  flagName,
  flagRegions,
  flagsIn,
  popularFlags,
  type FlagRegion,
} from "../../src/lib/entities/flag/index.js";
import {
  flagShapes,
  type IconCatalog,
  type IconifySpec,
} from "../../src/lib/entities/icon-set/index.js";
import { addLocal, type LocalEntry } from "./borrow.ts";

/** 그림을 가져올 Iconify 묶음. 같은 국기가 4:3과 1:1로 들어 있다. */
export const flagSource: IconifySpec = {
  prefix: "flag",
  title: "Flag Icons",
  homepage: "https://flagicons.lipis.dev",
  license: { name: "MIT", url: "https://github.com/lipis/flag-icons/blob/main/LICENSE" },
  variants: [
    { value: "4x3", label: "4:3", suffix: "-4x3" },
    { value: "1x1", label: "1:1", suffix: "-1x1" },
  ],
};

/** "국기"라는 낱말. 없는 언어는 나라 이름만 붙인다. */
const flagWord: Record<string, string> = {
  ko: "국기",
  ja: "国旗",
  "zh-hans": "国旗",
  "zh-hant": "國旗",
};

/** 대륙 이름. "유럽"으로 치면 유럽의 국기가 모인다. */
const regionWords: Record<FlagRegion, { en: string; ko: string; ja: string }> = {
  asia: { en: "asia", ko: "아시아", ja: "アジア" },
  europe: { en: "europe", ko: "유럽", ja: "ヨーロッパ" },
  africa: { en: "africa", ko: "아프리카", ja: "アフリカ" },
  americas: { en: "americas", ko: "아메리카", ja: "アメリカ大陸" },
  oceania: { en: "oceania", ko: "오세아니아", ja: "オセアニア" },
  world: { en: "organization", ko: "국제기구", ja: "国際機関" },
};

const scriptOf = (word: string) =>
  /\p{sc=Hangul}/u.test(word) ? "ko" : /^[\x20-\x7e]+$/.test(word) ? "en" : "ja";

/** 국기 목록. 흔히 쓰는 국기가 앞이고, 나머지는 대륙별 코드 차례다. */
export function flagEntries(languages: readonly string[] = ["ko"]): LocalEntry[] {
  return flagRegions.flatMap((region) =>
    flagsIn[region].map((code): LocalEntry => {
      const aliases = aliasesOf(code);
      const said = (language: string) => aliases.filter((word) => scriptOf(word) === language);
      const words = regionWords[region];
      const popular = popularFlags.indexOf(code);
      const icon: LocalEntry = {
        name: code,
        tags: [flagName(code, "en").toLowerCase(), "flag", ...said("en"), words.en],
        category: region,
        popularity: popular < 0 ? flagCodes.length - flagCodes.indexOf(code) : 400 - popular,
      };
      for (const language of languages) {
        if (language === "en") continue;
        addLocal(icon, language, [
          flagName(code, language),
          ...(flagWord[language] ? [flagWord[language]] : []),
          ...(language === "ko" || language === "ja" ? [...said(language), words[language]] : []),
        ]);
      }
      return icon;
    }),
  );
}

/** 국기 파일들: 자리(`circle/kr.svg`) → SVG. 원본에 없는 국기가 있으면 던진다. */
export function flagFiles(
  source: Pick<IconCatalog, "bodies" | "size" | "sizes">,
): [string, string][] {
  return flagCodes.flatMap((code) =>
    flagShapes.flatMap((shape) => {
      const name = `${code}-${shape === "circle" || shape === "square" ? "1x1" : "4x3"}`;
      const body = source.bodies?.[name];
      if (!body) throw new Error(`국기 그림이 없다: ${name}`);
      const [width, height] = source.sizes?.[name] ?? source.size ?? [512, 512];
      const raw = `<svg viewBox="0 0 ${width} ${height}">${body}</svg>`;
      return [
        [`${shape}/${code}.svg`, composeFlag(raw, shape, true)] as [string, string],
        [`${shape}-plain/${code}.svg`, composeFlag(raw, shape, false)] as [string, string],
      ];
    }),
  );
}

export async function writeFlagFiles(
  out: string,
  source: Pick<IconCatalog, "bodies" | "size" | "sizes">,
): Promise<void> {
  for (const shape of flagShapes)
    for (const end of ["", "-plain"])
      await mkdir(join(out, "flags", `${shape}${end}`), { recursive: true });
  const files = flagFiles(source);
  await Promise.all(files.map(([path, svg]) => writeFile(join(out, "flags", path), svg)));
  console.log(`flags: 국기 ${flagCodes.length}개, 그림 ${files.length}개`);
}
