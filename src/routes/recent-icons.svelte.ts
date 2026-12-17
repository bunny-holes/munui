import type { OptionValues } from "#lib/entities/icon-set/index.js";

/** 넣거나 복사한 아이콘 하나: 세트, 이름, 그때의 세트 값(굵기·채움 등). */
export interface RecentIcon {
  setId: string;
  name: string;
  values: OptionValues;
}

const recentKey = "munui.recent";

/** 기록에 남기는 아이콘 수. 4칸 격자로 열두 줄이다. */
export const recentLimit = 48;

function saved(): RecentIcon[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(recentKey) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentIcon =>
          typeof item?.setId === "string" &&
          typeof item?.name === "string" &&
          typeof item?.values === "object" &&
          item.values !== null,
      )
      .slice(0, recentLimit);
  } catch {
    return [];
  }
}

/**
 * 넣거나 복사한 아이콘의 기록. 새것부터이고, 같은 세트의 같은 아이콘은 하나만 남아 맨 앞으로 온다. 이 기기의
 * 저장소에만 둔다.
 */
export class RecentIcons {
  items = $state<RecentIcon[]>(saved());

  add = (icon: RecentIcon): void => {
    const rest = this.items.filter((item) => item.setId !== icon.setId || item.name !== icon.name);
    this.items = [{ ...icon, values: { ...icon.values } }, ...rest].slice(0, recentLimit);
    this.#save();
  };

  clear = (): void => {
    this.items = [];
    this.#save();
  };

  #save(): void {
    try {
      localStorage.setItem(recentKey, JSON.stringify(this.items));
    } catch {
      // 저장하지 못해도 이번 작업창에서는 기록이 보인다.
    }
  }
}
