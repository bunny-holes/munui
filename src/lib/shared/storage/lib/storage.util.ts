/** 이 기기의 저장소. 막힌 창에서는 null이고, 그때는 이번 작업창에서만 기억한다. */
export type Store = Pick<Storage, "getItem" | "setItem">;

export function browserStorage(): Store | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function read(key: string, storage: Store | null = browserStorage()): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** 넣는다. 저장소가 찼거나 막혔으면 false. */
export function write(
  key: string,
  value: string,
  storage: Store | null = browserStorage(),
): boolean {
  try {
    storage?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** 목록을 읽는다. 깨진 값과 모양이 틀린 줄은 버린다. */
export function readList<T>(
  key: string,
  limit: number,
  isItem: (value: unknown) => value is T,
  storage: Store | null = browserStorage(),
): T[] {
  try {
    const parsed: unknown = JSON.parse(read(key, storage) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isItem).slice(0, limit) : [];
  } catch {
    return [];
  }
}

/** 새것부터 놓인 목록을 넣는다. 저장소가 차면 오래된 것부터 빼며 다시 넣는다. */
export function writeList<T>(
  key: string,
  items: T[],
  storage: Store | null = browserStorage(),
): T[] {
  let keep = items.length;
  while (!write(key, JSON.stringify(items.slice(0, keep)), storage) && keep > 0) keep -= 1;
  return items;
}
