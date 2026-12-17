// 국기 세트의 이름(ISO 3166 두 글자 나라 코드)에 한글·영어 나라 이름을 검색어로 붙인다. Intl이 아는 이름을 쓴다.
import type { IconEntry } from "../../src/lib/entities/icon-set/index.js";

const korean = new Intl.DisplayNames(["ko"], { type: "region" });
const english = new Intl.DisplayNames(["en"], { type: "region" });

/** `kr` → ko `["대한민국", "국기"]`, tags `["south korea", "flag"]`. 나라 코드가 아닌 이름은 그대로 둔다. */
export function nameFlags(icons: IconEntry[]): IconEntry[] {
  for (const icon of icons) {
    if (!/^[a-z]{2}$/.test(icon.name)) continue;
    const code = icon.name.toUpperCase();
    const ko = korean.of(code);
    const en = english.of(code);
    if (!ko || ko === code) continue;
    icon.ko = [ko, "국기"];
    icon.tags = [...new Set([...icon.tags, en!.toLowerCase(), "flag"])];
  }
  return icons;
}
