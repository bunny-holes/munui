import {
  photoKey,
  searchPhotos,
  type Photo,
  type PhotoKind,
  type PhotoSource,
} from "#lib/entities/photo/index.js";
import { locale, tError } from "#lib/shared/i18n/index.js";

/**
 * 검색어가 없을 때 대신 찾는 말. 제공처의 인기 사진은 동물과 풍경이 대부분이라 발표 자료에 쓸 만한 것으로 시작한다. 텍스처는
 * 인기 순이 그대로 쓸 만해 비워 둔다.
 */
const starters: Record<PhotoKind, string> = {
  photo: "business team office",
  illustration: "business team",
  texture: "",
};

/** 다음 쪽을 받지 못했을 때 쉬는 시간(ms). */
const rest = 5000;

/** 사진 탭의 상태: 찾는 조건과 받은 사진들, 고른 사진. 조건이 바뀌면 첫 쪽부터 다시 받는다. */
export class PhotoFinder {
  readonly #search: typeof searchPhotos;
  query = $state("");
  kind = $state<PhotoKind>("photo");
  /** 고른 제공처. null이면 전체다. */
  source = $state<PhotoSource | null>(null);
  /** 지금 갈래에서 고를 수 있는 제공처. */
  offered = $state<PhotoSource[]>([]);
  /** 첫 답이 오기 전에는 null. */
  items = $state.raw<Photo[] | null>(null);
  next = $state<number | null>(null);
  /** 뒤쪽을 멀리 앞서 받아도 되는지. */
  roomy = $state(true);
  busy = $state(false);
  /** 첫 쪽부터 다시 받는 중. 다음 쪽을 미리 받는 동안에는 화면을 흐리지 않는다. */
  renewing = $state(false);
  error = $state<string | null>(null);
  selected = $state<string | null>(null);
  /** 즐겨찾기를 보는 중. 찾던 조건과 사진은 그대로 두고 화면만 바꾼다. */
  favored = $state(false);
  readonly #favorites: () => Photo[];
  /** 격자에 보일 사진들. 즐겨찾기는 검색어가 있으면 제목과 작가로 거른다. */
  readonly shown = $derived.by(() => {
    if (!this.favored) return this.items;
    const words = this.query.toLowerCase().split(/\s+/).filter(Boolean);
    return this.#favorites().filter((photo) => {
      const text = `${photo.title} ${photo.author}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  });
  readonly picked = $derived(
    this.shown?.find((photo) => photoKey(photo) === this.selected) ?? null,
  );
  /** 가장 늦은 요청의 번호. 앞선 요청의 답은 버린다. */
  #turn = 0;
  /** 다음 쪽을 받지 못하면 이때까지 다시 묻지 않는다. */
  #restUntil = 0;

  constructor(search: typeof searchPhotos = searchPhotos, favorites: () => Photo[] = () => []) {
    this.#search = search;
    this.#favorites = favorites;
  }

  /** 즐겨찾기를 열기 전의 검색어. */
  #before = "";

  /** 즐겨찾기를 열거나 닫는다. 열 때는 검색어를 비워 모두 보이고, 닫으면 찾던 말과 사진으로 돌아간다. */
  toggleFavored = (): void => {
    this.selected = null;
    if (this.favored) {
      this.#leave();
      return;
    }
    this.#before = this.query;
    this.query = "";
    this.favored = true;
  };

  #leave(): void {
    if (!this.favored) return;
    this.favored = false;
    this.query = this.#before;
  }

  /** 첫 쪽부터 다시 받는다. 답이 올 때까지 지금 사진들을 그대로 둔다. */
  load = (): Promise<void> => this.#fetch(1);

  /** 다음 쪽을 뒤에 붙인다. */
  more = async (): Promise<void> => {
    if (this.favored || this.next === null || this.busy || Date.now() < this.#restUntil) return;
    await this.#fetch(this.next);
  };

  search = (query: string): void => {
    const next = query.trim();
    if (next === this.query) return;
    this.query = next;
    // 즐겨찾기에서는 모아 둔 것만 거르고 제공처에 묻지 않는다.
    if (!this.favored) void this.load();
  };

  /** 주제를 누르면 즐겨찾기를 닫고 찾는다. */
  browse = (query: string): void => {
    this.#leave();
    this.search(query);
  };

  setKind = (kind: PhotoKind): void => {
    this.#leave();
    this.kind = kind;
    // 갈래마다 제공처가 달라, 없는 곳을 고른 채로 두지 않는다.
    this.source = null;
    void this.load();
  };

  setSource = (source: PhotoSource | null): void => {
    this.#leave();
    this.source = source;
    void this.load();
  };

  select = (key: string | null): void => {
    this.selected = key;
  };

  async #fetch(page: number): Promise<void> {
    const turn = ++this.#turn;
    this.busy = true;
    if (page === 1) {
      this.renewing = true;
      this.error = null;
      this.#restUntil = 0;
    }
    try {
      const found = await this.#search({
        query: this.query || starters[this.kind],
        kind: this.kind,
        source: this.source,
        language: locale.wanted,
        page,
      });
      if (turn !== this.#turn) return;
      const before = page > 1 ? (this.items ?? []) : [];
      // 쪽 사이에 새 사진이 끼면 같은 사진이 두 번 올 수 있다.
      const seen = new Set(before.map(photoKey));
      this.items = [...before, ...found.items.filter((photo) => !seen.has(photoKey(photo)))];
      this.next = found.next;
      this.roomy = found.roomy;
      this.offered = found.offered;
      if (!this.picked) this.selected = null;
    } catch (error) {
      if (turn !== this.#turn) return;
      // 미리 받던 다음 쪽이면 보던 사진을 그대로 두고, 잠시 뒤 스크롤할 때 다시 받는다.
      if (page > 1) {
        this.#restUntil = Date.now() + rest;
        return;
      }
      this.items = [];
      this.next = null;
      this.selected = null;
      this.error = tError(error, "photo.searchFailed");
    } finally {
      if (turn === this.#turn) {
        this.busy = false;
        this.renewing = false;
      }
    }
  }
}
