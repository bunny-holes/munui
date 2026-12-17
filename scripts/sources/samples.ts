// 세트 고르기의 견본을 고른다. 모든 세트에서 같은 뜻의 아이콘을 골라 디자인을 나란히 견주게 한다.
import type { IconCatalog, SetSamples } from "../../src/lib/entities/icon-set/index.js";

/** 견본 수. 세트 고르기의 한 줄에 들어간다. */
export const sampleCount = 6;

/**
 * 뜻마다 세트들이 쓰는 이름들. 앞의 뜻부터 그 세트에 있는 첫 이름을 고른다. 아이콘 세트는 앞의 여섯 뜻으로 차고,
 * 로고·국기·이모지는 뒤의 이름들로 찬다.
 */
const wanted: readonly (readonly string[])[] = [
  ["home", "home-1", "home-01", "house"],
  ["search", "magnifier", "magnifying-glass", "magnify", "search-1", "search-01"],
  ["star"],
  ["heart", "favorite"],
  ["settings", "setting", "cog", "gear", "settings-1"],
  ["person", "user", "user-1", "user-3", "account", "people"],
  ["google"],
  ["apple"],
  ["microsoft"],
  ["github"],
  ["figma"],
  ["slack"],
  ["react"],
  ["python"],
  ["javascript"],
  ["docker"],
  ["git"],
  ["typescript"],
  ["kr"],
  ["us"],
  ["jp"],
  ["gb"],
  ["fr"],
  ["de"],
  ["red-heart"],
  ["glowing-star"],
  ["fire"],
  ["thumbs-up"],
  ["light-bulb"],
  ["party-popper"],
];

/**
 * 목록에서 견본을 고르고, 그림을 싣는 세트면 견본의 갈래 그림(이름 + `suffixes`의 끝)을 함께 싣는다. `suffixes`는
 * 세트의 갈래 끝들이고 기본 갈래의 끝(대개 빈 글)도 든다.
 */
export function pickSamples(
  catalog: Omit<IconCatalog, "set" | "source">,
  suffixes: readonly string[] = [""],
): SetSamples {
  const names = new Set(catalog.icons.map((icon) => icon.name));
  const picked: string[] = [];
  for (const choices of wanted) {
    if (picked.length === sampleCount) break;
    const found = choices.find((name) => names.has(name));
    if (found) picked.push(found);
  }
  for (const icon of catalog.icons) {
    if (picked.length === sampleCount) break;
    if (!picked.includes(icon.name)) picked.push(icon.name);
  }
  const samples: SetSamples = { count: catalog.icons.length, names: picked };
  if (!catalog.bodies) return samples;
  const wantedNames = new Set(
    picked.flatMap((name) => suffixes.map((suffix) => `${name}${suffix}`)),
  );
  const bodies = Object.fromEntries(
    Object.entries(catalog.bodies).filter(([full]) => wantedNames.has(full)),
  );
  const sizes = Object.fromEntries(
    Object.entries(catalog.sizes ?? {}).filter(([full]) => full in bodies),
  );
  return {
    ...samples,
    bodies,
    ...(catalog.size ? { size: catalog.size } : {}),
    ...(Object.keys(sizes).length > 0 ? { sizes } : {}),
  };
}
