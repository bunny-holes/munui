import {
  clientKey,
  fetchSuggestions,
  sendSuggestion,
  type Suggestion,
  type SuggestionDraft,
  type Visibility,
} from "#lib/entities/suggestion/index.js";

/** 건의 페이지가 Worker와 주고받는 두 일. 시험에서는 가짜로 바꾼다. */
export interface SuggestionApi {
  list: typeof fetchSuggestions;
  send: typeof sendSuggestion;
}

const reason = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

/** 건의 페이지의 상태: 공개 건의 목록과 쪽 넘기기, 보내기. */
export class SuggestionBoard {
  readonly #api: SuggestionApi;

  /** 받은 공개 건의. 새것부터다. 처음 받기 전에는 null이다. */
  items = $state<Suggestion[] | null>(null);
  /** 더 오래된 쪽을 받을 값. 끝이면 null. */
  next = $state<number | null>(null);
  loading = $state(false);
  /** 목록을 받지 못한 까닭. */
  failure = $state<string | null>(null);
  sending = $state(false);
  /** 보내지 못한 까닭. */
  error = $state<string | null>(null);
  /** 방금 보낸 건의의 공개 여부. 다시 쓰기 시작하면 지운다. */
  sent = $state<Visibility | null>(null);

  constructor(
    api: SuggestionApi = {
      list: fetchSuggestions,
      // 이 브라우저를 기억해 보내, 작업창과 같은 곳이면 내 건의에서 다시 본다.
      send: (draft) => sendSuggestion(draft, clientKey()),
    },
  ) {
    this.#api = api;
  }

  /** 첫 쪽을 받는다. 다시 받기에도 쓴다. */
  async load(): Promise<void> {
    await this.#page(null, true);
  }

  /** 다음 쪽을 받아 뒤에 붙인다. */
  async more(): Promise<void> {
    if (this.next !== null) await this.#page(this.next, false);
  }

  async #page(before: number | null, replace: boolean): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    this.failure = null;
    try {
      const page = await this.#api.list(before);
      // 보낸 건의를 맨 위에 먼저 올린 뒤 받은 쪽이 오면 겹칠 수 있어 id로 거른다.
      const kept = replace ? [] : (this.items ?? []);
      const seen = new Set(kept.map((item) => item.id));
      this.items = [...kept, ...page.items.filter((item) => !seen.has(item.id))];
      this.next = page.next;
    } catch (error) {
      this.failure = reason(error, "건의 목록을 받지 못했습니다.");
    } finally {
      this.loading = false;
    }
  }

  /** 건의를 보낸다. 보냈으면 true다. 공개 건의는 목록 맨 위에 올린다. */
  async send(draft: SuggestionDraft): Promise<boolean> {
    if (this.sending) return false;
    this.sending = true;
    this.error = null;
    this.sent = null;
    try {
      const sent = await this.#api.send(draft);
      const added = sent.suggestion;
      if (added && this.items) this.items = [added, ...this.items];
      this.sent = sent.visibility;
      return true;
    } catch (error) {
      this.error = reason(error, "건의를 보내지 못했습니다. 인터넷 연결을 확인하세요.");
      return false;
    } finally {
      this.sending = false;
    }
  }

  /** 새 건의를 쓰기 시작하면 지난 결과 문구를 지운다. */
  edit(): void {
    this.sent = null;
    this.error = null;
  }
}
