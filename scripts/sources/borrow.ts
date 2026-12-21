// Material Symbols 목록에서 다른 세트로 언어별 검색어, 영어 검색어, 인기도를 빌려 온다. Material Symbols만 언어별
// 검색어를 모델로 만들어 두었고(scripts/terms.ts), 다른 세트는 이름이 같은 아이콘이 많아 그 결과를 나눠 쓴다.
import type { IconEntry } from "../../src/lib/entities/icon-set/index.js";

/** 목록을 만드는 동안의 아이콘: 언어 → 그 언어의 검색어를 함께 든다. 내보낼 때 언어별 파일로 나눈다. */
export type LocalEntry = IconEntry & { local?: Record<string, string[]> };

/** 같은 뜻의 갈래를 나타내는 이름 끝. 떼고 나서 Material 이름과 맞춰 본다(`home-alt-2` → `home`). */
const variantTail =
  /(-(\d+|alt|outline|outlined|line|o|solid|fill|filled|rounded|sharp|bold|regular|light|thin))+$/;

const merge = (a: readonly string[] | undefined, b: readonly string[]) => [
  ...new Set([...(a ?? []), ...b]),
];

/** 아이콘에 한 언어의 검색어를 더한다. 이미 있으면 뒤에 겹치지 않게 붙인다. */
export function addLocal(icon: LocalEntry, language: string, terms: readonly string[]): void {
  if (terms.length === 0) return;
  icon.local ??= {};
  icon.local[language] = merge(icon.local[language], terms);
}

/**
 * `icons`의 아이콘마다 Material의 같은 이름(밑줄은 붙임표로)을 찾아 언어별·영어 검색어와 인기도를 옮긴다. 이름이
 * 같으면 인기도를 그대로, 갈래 끝을 떼고 같으면 절반을 준다. 맞는 이름이 없으면 이름의 낱말마다 Material의 한 낱말
 * 아이콘 뜻(`vocabulary`)을 언어마다 붙인다. 돌려주는 목록은 인기도 순이다.
 */
export function borrowFromMaterial(
  material: readonly LocalEntry[],
  icons: LocalEntry[],
): LocalEntry[] {
  const byName = new Map(material.map((icon) => [icon.name.replaceAll("_", "-"), icon]));
  const languages = [...new Set(material.flatMap((icon) => Object.keys(icon.local ?? {})))];
  const words = new Map(languages.map((language) => [language, vocabulary(material, language)]));
  /** 낱말 → 그 낱말이 이름에 든 Material 아이콘의 가장 높은 인기도. */
  const topByWord = new Map<string, number>();
  for (const icon of material)
    for (const word of icon.name.split("_"))
      topByWord.set(word, Math.max(topByWord.get(word) ?? 0, icon.popularity));
  for (const icon of icons) {
    const exact = byName.get(icon.name);
    const near = exact ?? byName.get(icon.name.replace(variantTail, ""));
    if (near) {
      for (const [language, terms] of Object.entries(near.local ?? {}))
        addLocal(icon, language, terms);
      icon.tags = merge(icon.tags, near.tags);
      icon.popularity = exact ? near.popularity : Math.round(near.popularity / 2);
      continue;
    }
    for (const [language, meaning] of words)
      addLocal(
        icon,
        language,
        icon.name.split("-").flatMap((word) => meaning.get(word) ?? []),
      );
    // 낱말 하나뿐인 이름(`heart`)은 그 낱말이 든 Material 아이콘(`heart_plus`)보다 앞에 둔다. 갈래 끝은 떼고 본다.
    const stem = icon.name.replace(variantTail, "");
    const top = stem.includes("-") ? undefined : topByWord.get(stem);
    if (top !== undefined) icon.popularity = top + 1;
  }
  return icons
    .map((icon, index) => ({ icon, index }))
    .sort((a, b) => b.icon.popularity - a.icon.popularity || a.index - b.index)
    .map(({ icon }) => icon);
}

/**
 * 영어 낱말 → 한 언어의 뜻. 한 낱말 아이콘(`cloud`)이 있으면 그 앞의 검색어 둘이고, 없으면 그 낱말이 이름에 든
 * Material 아이콘(셋 이상)의 절반 넘게에 나오는 검색어나 그 낱말이다(`왼쪽 화살표`의 `화살표`).
 */
export function vocabulary(
  material: readonly LocalEntry[],
  language = "ko",
): Map<string, string[]> {
  const words = new Map<string, string[]>();
  const seen = new Map<string, Map<string, number>>();
  const count = new Map<string, number>();
  for (const icon of material) {
    const local = icon.local?.[language];
    if (!local) continue;
    if (!icon.name.includes("_")) words.set(icon.name, local.slice(0, 2));
    for (const word of new Set(icon.name.split("_"))) {
      if (word.length < 3) continue;
      count.set(word, (count.get(word) ?? 0) + 1);
      const terms = seen.get(word) ?? seen.set(word, new Map()).get(word)!;
      for (const term of new Set(local.flatMap((text) => [text, ...text.split(" ")])))
        terms.set(term, (terms.get(term) ?? 0) + 1);
    }
  }
  for (const [word, terms] of seen) {
    const total = count.get(word)!;
    if (words.has(word) || total < 3) continue;
    const common = [...terms]
      .filter(([, n]) => n * 2 > total)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([term]) => term);
    if (common.length > 0) words.set(word, common);
  }
  return words;
}
