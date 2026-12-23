// 이 기기의 저장소에만 두는 목록: 최근 아이콘, 즐겨찾기(아이콘과 사진), 최근 색.
import { crossKey, movedIcon, safeColor, type OptionValues } from "#lib/entities/icon-set/index.js";
import { isPhotoId, photoKey, photoSources, type Photo } from "#lib/entities/photo/index.js";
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
export const favoritePhotosLimit = 120;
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
  constructor(key: string, limit: number) {
    super(key, limit, isSavedIcon);
    // 국기 세트가 셋이던 때의 것을 옮긴다. 같은 국기가 겹치면 앞의 것만 둔다.
    const moved = new Map<string, SavedIcon>();
    for (const icon of this.items.map(movedIcon)) {
      const at = crossKey(icon.setId, icon.name);
      if (!moved.has(at)) moved.set(at, icon);
    }
    this.items = [...moved.values()];
  }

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
    super("munui.recent", recentLimit);
  }
}

/** 별을 누른 아이콘. 세트 고르기 맨 위의 "즐겨찾기"가 이것을 격자로 보인다. */
export class FavoriteIcons extends SavedIcons {
  constructor() {
    super("munui.favorites", favoritesLimit);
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

/** 그림 주소로 쓸 수 있는 글: https거나 무늬 서버의 것. */
const isImageUrl = (value: unknown): value is string =>
  typeof value === "string" && /^(https:\/\/|\/api\/photos\/)/.test(value);

function isPhoto(value: unknown): value is Photo {
  const photo = value as Partial<Photo> | null;
  return (
    typeof photo?.id === "string" &&
    isPhotoId(photo.id) &&
    photoSources.some((source) => source === photo.source) &&
    typeof photo.title === "string" &&
    typeof photo.author === "string" &&
    isImageUrl(photo.thumb) &&
    isImageUrl(photo.preview)
  );
}

/** 별을 누른 사진. 그림은 두지 않고 주소와 출처만 남긴다. */
export class FavoritePhotos extends SavedList<Photo> {
  constructor() {
    super("munui.favoritePhotos", favoritePhotosLimit, isPhoto);
  }

  find = (key: string): Photo | undefined => this.items.find((photo) => photoKey(photo) === key);

  /** 없으면 맨 앞에 넣고 있으면 뺀다. */
  toggle = (photo: Photo): void => {
    const same = this.find(photoKey(photo));
    this.save(same ? this.items.filter((item) => item !== same) : [photo, ...this.items]);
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
