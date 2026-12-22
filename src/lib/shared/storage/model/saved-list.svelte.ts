import { readList, writeList } from "../lib/storage.util.js";

/** 이 기기의 저장소에 남는 목록. 새것부터이고, 한도를 넘으면 오래된 것부터 빠진다. */
export class SavedList<T> {
  readonly #key: string;
  readonly #limit: number;
  items = $state.raw<T[]>([]);

  constructor(key: string, limit: number, isItem: (value: unknown) => value is T) {
    this.#key = key;
    this.#limit = limit;
    this.items = readList(key, limit, isItem);
  }

  protected save(items: T[]): void {
    this.items = writeList(this.#key, items.slice(0, this.#limit));
  }

  /** `item`을 `before` 앞으로 옮긴다. null이면 맨 뒤다. 목록에 없는 것이면 그대로 둔다. */
  move = (item: T, before: T | null): void => {
    if (item === before || !this.items.includes(item)) return;
    const rest = this.items.filter((other) => other !== item);
    const at = before === null ? rest.length : rest.indexOf(before);
    if (at < 0) return;
    this.save([...rest.slice(0, at), item, ...rest.slice(at)]);
  };

  clear = (): void => this.save([]);
}
