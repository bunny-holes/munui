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

  clear = (): void => this.save([]);
}
