<!-- @component 건의 페이지: 가입 없이 건의를 보내는 폼과 공개 건의 목록. 공개 여부는 보낼 때 고르고, 비공개 건의는 목록에 나오지 않는다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import {
    suggestionLimits,
    type Suggestion,
    type SuggestionDraft,
    type Visibility,
  } from "#lib/entities/suggestion/index.js";
  import { locale, t, type MessageKey } from "#lib/shared/i18n/index.js";

  type Props = {
    /** 받은 공개 건의. 처음 받기 전에는 null. */
    items: Suggestion[] | null;
    /** 더 받을 쪽이 있으면 null이 아니다. */
    next: number | null;
    loading: boolean;
    /** 목록을 받지 못한 까닭. */
    failure: string | null;
    sending: boolean;
    /** 보내지 못한 까닭. */
    error: string | null;
    /** 방금 보낸 건의의 공개 여부. */
    sent: Visibility | null;
    /** 보냈으면 true. 그때 내용 칸을 비운다. */
    onSend: (draft: SuggestionDraft) => Promise<boolean>;
    onEdit: () => void;
    onMore: () => void;
    onRetry: () => void;
  };

  let {
    items,
    next,
    loading,
    failure,
    sending,
    error,
    sent,
    onSend,
    onEdit,
    onMore,
    onRetry,
  }: Props = $props();

  const choices: { value: Visibility; label: MessageKey; hint: MessageKey }[] = [
    { value: "public", label: "suggest.public", hint: "suggestions.publicHint" },
    { value: "private", label: "suggest.private", hint: "suggestions.privateHint" },
  ];
  const sentMessage: Record<Visibility, MessageKey> = {
    public: "suggestions.publicSent",
    private: "suggestions.privateSent",
  };

  const day = $derived(new Intl.DateTimeFormat(locale.language, { dateStyle: "medium" }));
  const dayOf = (iso: string) => day.format(new Date(iso));

  /** 내용 칸. 보내고 나면 비운다. 이름과 공개 여부는 이어 쓰는 건의에도 그대로 둔다. */
  let body = $state("");

  async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }): Promise<void> {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const done = await onSend({
      body,
      name: String(data.get("name") ?? ""),
      visibility: data.get("visibility") === "private" ? "private" : "public",
    });
    if (done) body = "";
  }

  /** 알릴 것이 없을 때도 알림 줄의 높이를 지킨다. 보통 공백은 줄이 접힌다. */
  const blank = "\u00a0";

  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

<div class={["min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <div class={["mx-auto max-w-3xl border-x border-surface-200-800"]}>
    <header class={["flex h-14 items-stretch border-b border-surface-950-50"]}>
      <a href={resolve("/")} class={["flex items-center gap-2 px-4 font-semibold", focusRing]}>
        <img src="/icons/icon.svg" alt="" width="24" height="24" class={["size-6"]} />
        {t("brand")}
      </a>
    </header>

    <main>
      <section aria-labelledby="send-title" class={["border-b border-surface-950-50"]}>
        <div class={["flex flex-col gap-2 px-6 pt-8 pb-6 md:px-10"]}>
          <h1 id="send-title" class={["text-3xl font-bold tracking-tight"]}>
            {t("suggest.title")}
          </h1>
          <p class={["text-surface-700-300"]}>
            {t("suggestions.lead")}
          </p>
        </div>
        <form class={["flex flex-col"]} onsubmit={submit} oninput={onEdit}>
          <label class={["flex flex-col border-t border-surface-200-800"]}>
            <span class={["px-6 pt-3 text-xs font-semibold md:px-10"]}>
              {t("suggestions.body")}
            </span>
            <textarea
              name="body"
              required
              rows="6"
              maxlength={suggestionLimits.body}
              placeholder={t("suggestions.bodyPlaceholder")}
              class={[
                "resize-y border-0 bg-transparent px-6 py-3 placeholder:text-surface-600-400 md:px-10",
                focusRing,
              ]}
              bind:value={body}></textarea>
          </label>
          <label class={["flex h-12 items-stretch border-t border-surface-200-800"]}>
            <span
              class={[
                "flex w-28 shrink-0 items-center px-6 text-xs font-semibold md:w-32 md:px-10",
              ]}
            >
              {t("suggestions.name")}
            </span>
            <input
              name="name"
              autocomplete="nickname"
              maxlength={suggestionLimits.name}
              placeholder={t("suggestions.namePlaceholder")}
              class={[
                "min-w-0 flex-1 border-0 bg-transparent px-3 placeholder:text-surface-600-400",
                focusRing,
              ]}
            />
          </label>
          <fieldset
            class={[
              "grid gap-px border-t border-surface-200-800 bg-surface-200-800 sm:grid-cols-2",
            ]}
          >
            <legend class={["sr-only"]}>{t("suggest.visibility")}</legend>
            {#each choices as choice (choice.value)}
              <label
                class={[
                  "relative flex cursor-pointer flex-col gap-1 bg-surface-50-950 px-6 py-3 has-checked:bg-surface-950-50 has-checked:text-surface-50-950 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-surface-500 md:px-10",
                ]}
              >
                <input
                  type="radio"
                  name="visibility"
                  value={choice.value}
                  checked={choice.value === "public"}
                  aria-labelledby={`visibility-${choice.value}`}
                  aria-describedby={`visibility-${choice.value}-hint`}
                  class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
                />
                <span id={`visibility-${choice.value}`} class={["font-semibold"]}>
                  {t(choice.label)}
                </span>
                <span id={`visibility-${choice.value}-hint`} class={["text-xs"]}>
                  {t(choice.hint)}
                </span>
              </label>
            {/each}
          </fieldset>
          <div class={["flex items-stretch border-t border-surface-950-50"]}>
            <p
              aria-live="polite"
              class={[
                "flex min-w-0 flex-1 items-center px-6 py-3 text-sm md:px-10",
                error ? "text-error-700-300" : "text-surface-700-300",
              ]}
            >
              {error ?? (sent ? t(sentMessage[sent]) : blank)}
            </p>
            <button
              type="submit"
              disabled={sending}
              class={[
                "h-12 shrink-0 bg-surface-950-50 px-8 font-semibold text-surface-50-950 outline-offset-2 hover:bg-surface-800-200 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:opacity-50",
              ]}
            >
              {sending ? t("suggest.sending") : t("suggest.send")}
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="list-title">
        <h2
          id="list-title"
          class={["border-b border-surface-200-800 px-6 py-3 text-sm font-semibold md:px-10"]}
        >
          {t("suggestions.list")}
        </h2>
        {#if items && items.length > 0}
          <ol>
            {#each items as item (item.id)}
              <li
                class={["flex flex-col gap-3 border-b border-surface-200-800 px-6 py-5 md:px-10"]}
              >
                <p class={["break-words whitespace-pre-wrap"]}>{item.body}</p>
                <p class={["text-xs text-surface-700-300"]}>
                  {item.name ?? t("suggestions.anonymous")} ·
                  <time datetime={item.createdAt}>{dayOf(item.createdAt)}</time>
                </p>
                {#if item.answer}
                  <div class={["flex flex-col gap-1 border-l-2 border-surface-950-50 pl-4"]}>
                    <p class={["text-xs font-semibold"]}>
                      {t("suggest.answer")}{item.answeredAt ? " · " : ""}{#if item.answeredAt}<time
                          datetime={item.answeredAt}
                        >
                          {dayOf(item.answeredAt)}
                        </time>{/if}
                    </p>
                    <p class={["break-words whitespace-pre-wrap"]}>{item.answer}</p>
                  </div>
                {/if}
              </li>
            {/each}
          </ol>
        {:else if items}
          <p class={["px-6 py-10 text-center text-surface-700-300 md:px-10"]}>
            {t("suggestions.empty")}
          </p>
        {/if}
        {#if failure}
          <div role="alert" class={["flex items-stretch border-b border-surface-200-800"]}>
            <p class={["flex flex-1 items-center px-6 py-3 text-sm text-error-700-300 md:px-10"]}>
              {failure}
            </p>
            <button
              type="button"
              class={[
                "h-12 shrink-0 border-l border-surface-200-800 px-6 hover:bg-surface-100-900",
                focusRing,
              ]}
              onclick={items ? onMore : onRetry}
            >
              {t("retry")}
            </button>
          </div>
        {:else if loading}
          <p class={["px-6 py-10 text-center text-surface-700-300 md:px-10"]}>
            {t("suggestions.loading")}
          </p>
        {:else if next !== null}
          <button
            type="button"
            class={[
              "flex h-12 w-full items-center justify-center hover:bg-surface-100-900",
              focusRing,
            ]}
            onclick={onMore}
          >
            {t("suggestions.more")}
          </button>
        {/if}
      </section>
    </main>
  </div>
</div>
