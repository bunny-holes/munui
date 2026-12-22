import {
  photoKey,
  searchPhotos,
  type Photo,
  type PhotoKind,
  type PhotoOrientation,
  type PhotoSource,
} from "#lib/entities/photo/index.js";
import { locale, tError } from "#lib/shared/i18n/index.js";

/** 사진 탭의 상태: 찾는 조건과 받은 사진들, 고른 사진. 조건이 바뀌면 첫 쪽부터 다시 받는다. */
export class PhotoFinder {
  readonly #search: typeof searchPhotos;
  query = $state("");
  kind = $state<PhotoKind>("photo");
  orientation = $state<PhotoOrientation>("any");
  /** 지금 결과를 준 제공처. */
  sources = $state<PhotoSource[]>([]);
  /** 첫 답이 오기 전에는 null. */
  items = $state.raw<Photo[] | null>(null);
  next = $state<number | null>(null);
  busy = $state(false);
  error = $state<string | null>(null);
  selected = $state<string | null>(null);
  readonly picked = $derived(
    this.items?.find((photo) => photoKey(photo) === this.selected) ?? null,
  );
  /** 가장 늦은 요청의 번호. 앞선 요청의 답은 버린다. */
  #turn = 0;

  constructor(search: typeof searchPhotos = searchPhotos) {
    this.#search = search;
  }

  /** 첫 쪽부터 다시 받는다. 답이 올 때까지 지금 사진들을 그대로 둔다. */
  load = (): Promise<void> => this.#fetch(1);

  /** 다음 쪽을 뒤에 붙인다. */
  more = async (): Promise<void> => {
    if (this.next !== null && !this.busy) await this.#fetch(this.next);
  };

  search = (query: string): void => {
    const next = query.trim();
    if (next === this.query) return;
    this.query = next;
    void this.load();
  };

  setKind = (kind: PhotoKind): void => {
    this.kind = kind;
    void this.load();
  };

  setOrientation = (orientation: PhotoOrientation): void => {
    this.orientation = orientation;
    void this.load();
  };

  select = (key: string | null): void => {
    this.selected = key;
  };

  async #fetch(page: number): Promise<void> {
    const turn = ++this.#turn;
    this.busy = true;
    this.error = null;
    try {
      const found = await this.#search({
        query: this.query,
        kind: this.kind,
        orientation: this.orientation,
        language: locale.wanted,
        page,
      });
      if (turn !== this.#turn) return;
      const before = page > 1 ? (this.items ?? []) : [];
      // 쪽 사이에 새 사진이 끼면 같은 사진이 두 번 올 수 있다.
      const seen = new Set(before.map(photoKey));
      this.items = [...before, ...found.items.filter((photo) => !seen.has(photoKey(photo)))];
      this.next = found.next;
      this.sources = page > 1 ? [...new Set([...this.sources, ...found.sources])] : found.sources;
      if (!this.picked) this.selected = null;
    } catch (error) {
      if (turn !== this.#turn) return;
      if (page === 1) {
        this.items = [];
        this.next = null;
        this.selected = null;
      }
      this.error = tError(error, "photo.searchFailed");
    } finally {
      if (turn === this.#turn) this.busy = false;
    }
  }
}
