// 이 기기의 저장소에만 두는 목록: 최근 아이콘, 즐겨찾기, 최근 색, 내 AI 아이콘.
import { aiStyles, type AiStyle } from "#lib/entities/ai-set/index.js";
import { safeColor, type OptionValues } from "#lib/entities/icon-set/index.js";
import { SavedList } from "#lib/shared/storage/index.js";

/** 기억하는 아이콘 하나: 세트, 이름, 그때의 세트 값(굵기·채움 등). */
export interface SavedIcon {
  setId: string;
  name: string;
  values: OptionValues;
}

/** AI로 그려 넣거나 복사한 아이콘 하나. 단색은 SVG 글, 컬러는 PNG data URL이다. */
export interface MyAiIcon {
  id: string;
  /** 그린 검색어. */
  name: string;
  style: AiStyle;
  svg: string | null;
  png: string | null;
}

/** 최근 아이콘 수. 4칸 격자로 열두 줄이다. */
export const recentLimit = 48;
export const favoritesLimit = 240;
/** 넣기 판에 보이는 최근 쓴 색 수. */
export const colorLimit = 8;
/** 컬러 PNG는 장마다 수십 KB라 저장소(5MB 남짓)를 넘지 않게 적게 둔다. */
export const myAiLimit = 24;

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

function isMyAiIcon(value: unknown): value is MyAiIcon {
  const item = value as Partial<MyAiIcon> | null;
  return (
    typeof item?.id === "string" &&
    typeof item.name === "string" &&
    aiStyles.includes(item.style as AiStyle) &&
    (typeof item.svg === "string" || typeof item.png === "string")
  );
}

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

/** 찾기 탭에서 AI로 그려 넣거나 복사한 그림. 서버에는 남지 않으므로 여기서 지우면 다시 받을 수 없다. */
export class MyAiIcons extends SavedList<MyAiIcon> {
  constructor() {
    super("munui.ai-icons", myAiLimit, isMyAiIcon);
  }

  add = (icon: Omit<MyAiIcon, "id">): MyAiIcon => {
    const same = this.items.find((item) => item.svg === icon.svg && item.png === icon.png);
    const kept = { ...icon, id: same?.id ?? crypto.randomUUID() };
    this.save([kept, ...this.items.filter((item) => item !== same)]);
    return kept;
  };

  remove = (id: string): void => this.save(this.items.filter((item) => item.id !== id));
}
