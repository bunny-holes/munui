import type { IconEntry } from "../../src/lib/entities/icon-set/index.js";

export const url = "https://fonts.google.com/metadata/icons?incomplete=1&key=material_symbols";

interface GoogleIcon {
  name: string;
  popularity: number;
  categories: string[];
  tags: string[];
  unsupported_families: string[];
}

const symbolFamilies = [
  "Material Symbols Outlined",
  "Material Symbols Rounded",
  "Material Symbols Sharp",
];

/** 소문자로 모으고, 이름과 같은 것과 "find icon"처럼 다른 태그 뒤에 " icon"만 붙인 것을 뺀다. */
export function cleanTags(name: string, tags: string[]): string[] {
  const all = new Set(tags.map((tag) => tag.toLowerCase()));
  return [...all].filter(
    (tag) => tag !== name && !(tag.endsWith(" icon") && all.has(tag.slice(0, -" icon".length))),
  );
}

/**
 * Google Fonts의 아이콘 메타데이터를 무늬 목록으로 옮긴다. 응답은 JSON 앞에 `)]}'` 줄이 붙어 온다. Material
 * Symbols 세 스타일을 모두 가진 아이콘만 남긴다(옛 Material Icons에만 있는 것은 뺀다).
 */
export function parse(text: string): IconEntry[] {
  const json = text.slice(text.indexOf("{"));
  const { icons } = JSON.parse(json) as { icons: GoogleIcon[] };
  return icons
    .filter((icon) => !icon.unsupported_families.some((family) => symbolFamilies.includes(family)))
    .map((icon) => ({
      name: icon.name,
      tags: cleanTags(icon.name, icon.tags),
      category: icon.categories[0] ?? "",
      popularity: icon.popularity,
    }))
    .sort((a, b) => b.popularity - a.popularity || a.name.localeCompare(b.name));
}
