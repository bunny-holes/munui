<!-- @component 작업창 안 건의: 짧은 폼과 "내 건의" 목록. 비공개 건의도 보낸 이 작업창에서는 답과 함께 다시 보인다. -->
<script lang="ts">
  import {
    suggestionLimits,
    type MySuggestion,
    type SuggestionDraft,
    type Visibility,
  } from "#lib/entities/suggestion/index.js";
  import { locale, t, type MessageKey } from "#lib/shared/i18n/index.js";

  type Props = {
    /** 이 작업창에서 보낸 건의. 처음 받기 전에는 null. */
    items: MySuggestion[] | null;
    loading: boolean;
    failure: string | null;
    sending: boolean;
    error: string | null;
    sent: Visibility | null;
    /** 보냈으면 true. 그때 내용 칸을 비운다. */
    onSend: (draft: SuggestionDraft) => Promise<boolean>;
    onEdit: () => void;
    onRetry: () => void;
  };

  let { items, loading, failure, sending, error, sent, onSend, onEdit, onRetry }: Props = $props();

  const choices: { value: Visibility; label: MessageKey }[] = [
    { value: "private", label: "suggest.private" },
    { value: "public", label: "suggest.public" },
  ];
  const hint: Record<Visibility, MessageKey> = {
    private: "suggest.privateHint",
    public: "suggest.publicHint",
  };
  const sentMessage: Record<Visibility, MessageKey> = {
    private: "suggest.privateSent",
    public: "suggest.publicSent",
  };

  let body = $state("");
  let visibility = $state<Visibility>("private");

  const day = $derived(new Intl.DateTimeFormat(locale.language, { dateStyle: "medium" }));
  const dayOf = (iso: string) => day.format(new Date(iso));

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (await onSend({ body, name: "", visibility })) body = "";
  }

  const blank = " ";
  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";
</script>

<form class={["flex flex-col border-b border-line-structure"]} onsubmit={submit} oninput={onEdit}>
  <label class={["flex flex-col"]}>
    <span class={["sr-only"]}>{t("suggest.body")}</span>
    <textarea
      name="body"
      required
      rows="4"
      maxlength={suggestionLimits.body}
      dir="auto"
      placeholder={t("suggest.placeholder")}
      class={[
        "resize-y border-0 bg-transparent px-3 py-2 text-sm placeholder:text-surface-600-400",
        focusRing,
      ]}
      bind:value={body}></textarea>
  </label>
  <fieldset class={["grid grid-cols-2 gap-px border-t border-line-division bg-line-division"]}>
    <legend class={["sr-only"]}>{t("suggest.visibility")}</legend>
    {#each choices as choice (choice.value)}
      <label
        class={[
          "relative flex h-9 cursor-pointer items-center justify-center bg-surface-50-950 text-sm has-checked:bg-accent-mid has-checked:font-semibold has-checked:text-on-tone has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent has-checked:has-focus-visible:outline-on-tone",
        ]}
      >
        <input
          type="radio"
          name="visibility"
          value={choice.value}
          bind:group={visibility}
          class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
        />
        {t(choice.label)}
      </label>
    {/each}
  </fieldset>
  <p class={["border-t border-line-division px-3 py-1.5 text-xs break-keep text-surface-700-300"]}>
    {t(hint[visibility])}
  </p>
  <div class={["flex items-stretch border-t border-line-structure"]}>
    <p
      aria-live="polite"
      class={[
        "flex min-w-0 flex-1 items-center px-3 text-xs",
        error ? "text-error-700-300" : "text-surface-700-300",
      ]}
    >
      {error ?? (sent ? t(sentMessage[sent]) : blank)}
    </p>
    <button
      type="submit"
      disabled={sending}
      class={[
        "h-10 shrink-0 bg-accent px-5 text-sm font-semibold text-on-tone outline-offset-2 hover:bg-accent-mid focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50",
      ]}
    >
      {sending ? t("suggest.sending") : t("suggest.send")}
    </button>
  </div>
</form>

<section aria-labelledby="mine-title">
  <h3
    id="mine-title"
    class={[
      "flex items-baseline justify-between gap-2 border-b border-line-division px-3 py-2 text-xs font-semibold",
    ]}
  >
    {t("suggest.mine")}
    <span class={["font-normal text-surface-700-300"]}>{t("suggest.mineNote")}</span>
  </h3>
  {#if items && items.length > 0}
    <ol>
      {#each items as item (item.id)}
        <li class={["flex flex-col gap-2 border-b border-line-division px-3 py-3 text-sm"]}>
          <p dir="auto" class={["break-words whitespace-pre-wrap"]}>{item.body}</p>
          <p class={["text-xs text-surface-700-300"]}>
            {item.visibility === "private" ? t("suggest.private") : t("suggest.public")} ·
            <time datetime={item.createdAt}>{dayOf(item.createdAt)}</time>
          </p>
          {#if item.answer}
            <div class={["flex flex-col gap-1 border-s-2 border-line-structure ps-3"]}>
              <p class={["text-xs font-semibold"]}>
                {t("suggest.answer")}{#if item.answeredAt}{" · "}<time datetime={item.answeredAt}>
                    {dayOf(item.answeredAt)}
                  </time>{/if}
              </p>
              <p class={["break-words whitespace-pre-wrap"]}>{item.answer}</p>
            </div>
          {:else}
            <p class={["text-xs text-surface-700-300"]}>{t("suggest.waiting")}</p>
          {/if}
        </li>
      {/each}
    </ol>
  {:else if failure}
    <div role="alert" class={["flex items-stretch border-b border-line-division"]}>
      <p class={["flex flex-1 items-center px-3 py-2 text-xs text-error-700-300"]}>{failure}</p>
      <button
        type="button"
        class={[
          "h-9 shrink-0 border-s border-line-division px-3 text-xs hover:bg-accent-hover",
          focusRing,
        ]}
        onclick={onRetry}
      >
        {t("retry")}
      </button>
    </div>
  {:else if loading}
    <p class={["px-3 py-6 text-center text-xs text-surface-700-300"]}>{t("suggest.loading")}</p>
  {:else if items}
    <p class={["px-3 py-6 text-center text-xs text-surface-700-300"]}>{t("suggest.empty")}</p>
  {/if}
</section>
