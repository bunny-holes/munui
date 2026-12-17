<!-- @component 작업창 안 건의: 짧은 폼과 "내 건의" 목록. 비공개 건의도 보낸 이 작업창에서는 답과 함께 다시 보인다. -->
<script lang="ts">
  import {
    suggestionLimits,
    type MySuggestion,
    type SuggestionDraft,
    type Visibility,
  } from "#lib/entities/suggestion/index.js";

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

  const choices: { value: Visibility; label: string }[] = [
    { value: "private", label: "비공개" },
    { value: "public", label: "공개" },
  ];
  const hint: Record<Visibility, string> = {
    private: "운영자와 이 작업창에서만 봅니다.",
    public: "건의 페이지에 올라 누구나 봅니다.",
  };
  const sentMessage: Record<Visibility, string> = {
    private: "받았습니다. 답이 오면 아래에 보입니다.",
    public: "올렸습니다. 답이 오면 아래에 보입니다.",
  };

  let body = $state("");
  let visibility = $state<Visibility>("private");

  const day = new Intl.DateTimeFormat("ko", { dateStyle: "medium" });
  const dayOf = (iso: string) => day.format(new Date(iso));

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (await onSend({ body, name: "", visibility })) body = "";
  }

  const blank = " ";
  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

<form class={["flex flex-col border-b border-surface-950-50"]} onsubmit={submit} oninput={onEdit}>
  <label class={["flex flex-col"]}>
    <span class={["sr-only"]}>건의 내용</span>
    <textarea
      name="body"
      required
      rows="4"
      maxlength={suggestionLimits.body}
      placeholder="바라는 기능, 불편한 점, 오류를 적어 주세요."
      class={[
        "resize-y border-0 bg-transparent px-3 py-2 text-sm placeholder:text-surface-600-400",
        focusRing,
      ]}
      bind:value={body}></textarea>
  </label>
  <fieldset class={["grid grid-cols-2 gap-px border-t border-surface-200-800 bg-surface-200-800"]}>
    <legend class={["sr-only"]}>공개 여부</legend>
    {#each choices as choice (choice.value)}
      <label
        class={[
          "relative flex h-9 cursor-pointer items-center justify-center bg-surface-50-950 text-sm has-checked:bg-surface-950-50 has-checked:font-semibold has-checked:text-surface-50-950 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-surface-500",
        ]}
      >
        <input
          type="radio"
          name="visibility"
          value={choice.value}
          bind:group={visibility}
          class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
        />
        {choice.label}
      </label>
    {/each}
  </fieldset>
  <p
    class={["border-t border-surface-200-800 px-3 py-1.5 text-xs break-keep text-surface-700-300"]}
  >
    {hint[visibility]}
  </p>
  <div class={["flex items-stretch border-t border-surface-950-50"]}>
    <p
      aria-live="polite"
      class={[
        "flex min-w-0 flex-1 items-center px-3 text-xs",
        error ? "text-error-700-300" : "text-surface-700-300",
      ]}
    >
      {error ?? (sent ? sentMessage[sent] : blank)}
    </p>
    <button
      type="submit"
      disabled={sending}
      class={[
        "h-10 shrink-0 bg-surface-950-50 px-5 text-sm font-semibold text-surface-50-950 outline-offset-2 hover:bg-surface-800-200 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:opacity-50",
      ]}>{sending ? "보내는 중" : "보내기"}</button
    >
  </div>
</form>

<section aria-labelledby="mine-title">
  <h3
    id="mine-title"
    class={[
      "flex items-baseline justify-between gap-2 border-b border-surface-200-800 px-3 py-2 text-xs font-semibold",
    ]}
  >
    내 건의
    <span class={["font-normal text-surface-700-300"]}>가입 없이 이 작업창이 기억합니다</span>
  </h3>
  {#if items && items.length > 0}
    <ol>
      {#each items as item (item.id)}
        <li class={["flex flex-col gap-2 border-b border-surface-200-800 px-3 py-3 text-sm"]}>
          <p class={["break-words whitespace-pre-wrap"]}>{item.body}</p>
          <p class={["text-xs text-surface-700-300"]}>
            {item.visibility === "private" ? "비공개" : "공개"} ·
            <time datetime={item.createdAt}>{dayOf(item.createdAt)}</time>
          </p>
          {#if item.answer}
            <div class={["flex flex-col gap-1 border-l-2 border-surface-950-50 pl-3"]}>
              <p class={["text-xs font-semibold"]}>
                답{#if item.answeredAt}{" · "}<time datetime={item.answeredAt}
                    >{dayOf(item.answeredAt)}</time
                  >{/if}
              </p>
              <p class={["break-words whitespace-pre-wrap"]}>{item.answer}</p>
            </div>
          {:else}
            <p class={["text-xs text-surface-700-300"]}>답을 기다리는 중</p>
          {/if}
        </li>
      {/each}
    </ol>
  {:else if failure}
    <div role="alert" class={["flex items-stretch border-b border-surface-200-800"]}>
      <p class={["flex flex-1 items-center px-3 py-2 text-xs text-error-700-300"]}>{failure}</p>
      <button
        type="button"
        class={[
          "h-9 shrink-0 border-l border-surface-200-800 px-3 text-xs hover:bg-surface-100-900",
          focusRing,
        ]}
        onclick={onRetry}>다시 받기</button
      >
    </div>
  {:else if loading}
    <p class={["px-3 py-6 text-center text-xs text-surface-700-300"]}>내 건의를 받는 중입니다.</p>
  {:else if items}
    <p class={["px-3 py-6 text-center text-xs text-surface-700-300"]}>아직 보낸 건의가 없습니다.</p>
  {/if}
</section>
