// 이 기기의 저장소에만 두는 목록: 최근 아이콘, 즐겨찾기, 최근 색.
import { safeColor, type OptionValues } from "#lib/entities/icon-set/index.js";
import { SavedList } from "#lib/shared/storage/index.js";

/** 기억하는 아이콘 하나: 세트, 이름, 그때의 세트 값(굵기·채움 등). */
export interface SavedIcon {
  setId: string;
  name: string;
  values: OptionValues;
}

/** 최근 아이콘 수. 4칸 격자로 열두 줄이다. */
export const recentLimit = 48;
export const favoritesLimit = 240;
/** 넣기 판에 보이는 최근 쓴 색 수. */
export const colorLimit = 8;

function isSavedIcon(value: unknown): value is SavedIcon {
  const item = value as Partial<SavedIcon> | null;
  return (
    typeof item?.setId === "string" &&
    typeof item.name === "string" &&
    typeof item.values === "object" &&
    item.values !== null
  );
}

const isColor = (value: unknown): value is string =>
  typeof value === "string" && safeColor(value, "") === value;

/** 같은 세트의 같은 아이콘은 하나만 남아 맨 앞으로 온다. */
class SavedIcons extends SavedList<SavedIcon> {
  find = (setId: string, name: string): SavedIcon | undefined =>
    this.items.find((item) => item.setId === setId && item.name === name);

  add = (icon: SavedIcon): void => {
    const same = this.find(icon.setId, icon.name);
    this.save([
      { ...icon, values: { ...icon.values } },
      ...this.items.filter((item) => item !== same),
    ]);
  };
}

/** 넣거나 복사한 아이콘의 기록. */
export class RecentIcons extends SavedIcons {
  constructor() {
    super("munui.recent", recentLimit, isSavedIcon);
  }
}

/** 별을 누른 아이콘. 세트 고르기 맨 위의 "즐겨찾기"가 이것을 격자로 보인다. */
export class FavoriteIcons extends SavedIcons {
  constructor() {
    super("munui.favorites", favoritesLimit, isSavedIcon);
  }

  has = (setId: string, name: string): boolean => this.find(setId, name) !== undefined;

  /** 없으면 넣고 있으면 뺀다. 넣었으면 true다. */
  toggle = (icon: SavedIcon): boolean => {
    const same = this.find(icon.setId, icon.name);
    if (same) this.save(this.items.filter((item) => item !== same));
    else this.add(icon);
    return !same;
  };
}

/** 넣거나 복사할 때 쓴 아이콘 색. 같은 색은 하나만 남는다. */
export class RecentColors extends SavedList<string> {
  constructor() {
    super("munui.colors", colorLimit, isColor);
  }

  add = (color: string): void => {
    const clean = safeColor(color, "");
    if (clean) this.save([clean, ...this.items.filter((item) => item !== clean)]);
  };
}
