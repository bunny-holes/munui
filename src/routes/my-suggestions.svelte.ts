import { t } from "#lib/shared/i18n/index.js";
import {
  clientKey,
  fetchMySuggestions,
  sendSuggestion,
  type MySuggestion,
  type SuggestionDraft,
  type Visibility,
} from "#lib/entities/suggestion/index.js";

/** 작업창 건의가 Worker와 주고받는 두 일. 시험에서는 가짜로 바꾼다. */
export interface MySuggestionApi {
  /** 이 작업창의 열쇠. 처음 부를 때 만들어 기억한다. */
  client: () => string;
  mine: typeof fetchMySuggestions;
  send: typeof sendSuggestion;
}

const reason = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

/** 작업창 안 건의: 보내기와, 이 작업창이 보낸 건의(공개·비공개, 답 포함) 목록. 가입 대신 작업창 열쇠로 기억한다. */
export class MySuggestions {
  readonly #api: MySuggestionApi;

  /** 내가 보낸 건의. 새것부터. 처음 받기 전에는 null. */
  items = $state<MySuggestion[] | null>(null);
  loading = $state(false);
  /** 목록을 받지 못한 까닭. */
  failure = $state<string | null>(null);
  sending = $state(false);
  /** 보내지 못한 까닭. */
  error = $state<string | null>(null);
  /** 방금 보낸 건의의 공개 여부. 다시 쓰기 시작하면 지운다. */
  sent = $state<Visibility | null>(null);

  constructor(
    api: MySuggestionApi = {
      client: () => clientKey(),
      mine: fetchMySuggestions,
      send: sendSuggestion,
    },
  ) {
    this.#api = api;
  }

  async load(): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    this.failure = null;
    try {
      this.items = (await this.#api.mine(this.#api.client())).items;
    } catch (error) {
      this.failure = reason(error, t("suggest.loadFailed"));
    } finally {
      this.loading = false;
    }
  }

  /** 건의를 보낸다. 보냈으면 true. 보낸 건의는 내 건의 맨 위에 올린다. */
  async send(draft: SuggestionDraft): Promise<boolean> {
    if (this.sending) return false;
    this.sending = true;
    this.error = null;
    this.sent = null;
    try {
      const sent = await this.#api.send(draft, this.#api.client());
      if (sent.mine) this.items = [sent.mine, ...(this.items ?? [])];
      this.sent = sent.visibility;
      return true;
    } catch (error) {
      this.error = reason(error, t("suggest.sendFailed"));
      return false;
    } finally {
      this.sending = false;
    }
  }

  edit(): void {
    this.sent = null;
    this.error = null;
  }
}
