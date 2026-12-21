import type { OptionValues } from "#lib/entities/icon-set/index.js";

/** 즐겨찾기에 넣은 아이콘 하나: 세트, 이름, 넣을 때의 세트 값(굵기·채움 등). */
export interface FavoriteIcon {
  setId: string;
  name: string;
  values: OptionValues;
}

const favoritesKey = "munui.favorites";

/** 즐겨찾기에 남기는 아이콘 수. 넘으면 오래된 것부터 빠진다. */
export const favoritesLimit = 240;

function saved(): FavoriteIcon[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(favoritesKey) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is FavoriteIcon =>
          typeof item?.setId === "string" &&
          typeof item?.name === "string" &&
          typeof item?.values === "object" &&
          item.values !== null,
      )
      .slice(0, favoritesLimit);
  } catch {
    return [];
  }
}

/**
 * 별을 누른 아이콘. 새것부터이고, 같은 세트의 같은 아이콘은 하나만 남는다. 세트 고르기 맨 위의 "즐겨찾기"가 이것을
 * 격자로 보인다. 이 기기의 저장소에만 둔다.
 */
export class FavoriteIcons {
  items = $state<FavoriteIcon[]>(saved());

  has = (setId: string, name: string): boolean =>
    this.items.some((item) => item.setId === setId && item.name === name);

  find = (setId: string, name: string): FavoriteIcon | undefined =>
    this.items.find((item) => item.setId === setId && item.name === name);

  /** 없으면 넣고 있으면 뺀다. 넣었으면 true다. */
  toggle = (icon: FavoriteIcon): boolean => {
    if (this.has(icon.setId, icon.name)) {
      this.items = this.items.filter(
        (item) => item.setId !== icon.setId || item.name !== icon.name,
      );
      this.#save();
      return false;
    }
    this.items = [{ ...icon, values: { ...icon.values } }, ...this.items].slice(0, favoritesLimit);
    this.#save();
    return true;
  };

  #save(): void {
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(this.items));
    } catch {
      // 저장하지 못해도 이번 작업창에서는 즐겨찾기가 보인다.
    }
  }
}
