import { safeColor } from "#lib/entities/icon-set/index.js";

const colorsKey = "munui.colors";

/** 넣기 판에 보이는 최근 쓴 색 수. */
export const colorLimit = 8;

function saved(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(colorsKey) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && safeColor(item, "") === item)
      .slice(0, colorLimit);
  } catch {
    return [];
  }
}

/** 넣거나 복사할 때 쓴 아이콘 색. 새것부터이고 같은 색은 하나만 남는다. 이 기기의 저장소에만 둔다. */
export class RecentColors {
  items = $state<string[]>(saved());

  add = (color: string): void => {
    const clean = safeColor(color, "");
    if (!clean) return;
    this.items = [clean, ...this.items.filter((item) => item !== clean)].slice(0, colorLimit);
    try {
      localStorage.setItem(colorsKey, JSON.stringify(this.items));
    } catch {
      // 저장하지 못해도 이번 작업창에서는 견본이 보인다.
    }
  };
}
