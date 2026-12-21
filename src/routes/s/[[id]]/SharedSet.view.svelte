<!-- @component 공유 AI 세트: 주제와 아이콘 8개, 칸마다 복사(단색 SVG)나 받기(컬러 PNG), 작업창 목록에 넣기, 신고. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { aiIconUrl, aiLimits, type AiSet } from "#lib/entities/ai-set/index.js";

  type Props = {
    set: AiSet | null;
    failure: string | null;
    /** 작업창 목록에 넣었으면 true. */
    saved: boolean;
    reported: boolean;
    /** 방금 복사한 칸. */
    copied: number | null;
    error: string | null;
    shareUrl: string;
    onCopy: (index: number) => void;
    onSave: () => void;
    onReport: (reason: string) => void;
  };

  let { set, failure, saved, reported, copied, error, shareUrl, onCopy, onSave, onReport }: Props =
    $props();

  let reason = $state("");
  const button =
    "flex h-10 items-center justify-center px-3 text-sm -outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

<div class={["min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <main class={["mx-auto flex max-w-2xl flex-col border-x border-surface-200-800"]}>
    <header class={["flex h-11 items-center justify-between border-b border-surface-950-50 px-3"]}>
      <a class={["text-sm font-semibold"]} href={resolve("/")}>무늬</a>
      <span class={["text-xs text-surface-700-300"]}>AI 아이콘 세트</span>
    </header>

    {#if failure}
      <p role="alert" class={["px-3 py-10 text-center text-sm"]}>{failure}</p>
    {:else if !set}
      <p class={["px-3 py-10 text-center text-sm text-surface-700-300"]}>세트를 받는 중입니다.</p>
    {:else}
      <section aria-labelledby="set-title" class={["flex flex-col"]}>
        <div class={["flex items-baseline justify-between gap-2 px-3 py-4"]}>
          <h1 id="set-title" class={["h3"]}>{set.topic}</h1>
          <span class={["shrink-0 text-xs text-surface-700-300"]}
            >{set.style === "glyph" ? "단색 SVG" : "컬러 PNG"} · {set.names.length}개</span
          >
        </div>
        <ul
          class={[
            "grid grid-cols-2 gap-px border-y border-surface-200-800 bg-surface-200-800 sm:grid-cols-4",
          ]}
        >
          {#each set.names as name, index (index)}
            <li class={["flex flex-col bg-surface-50-950"]}>
              <div class={["flex aspect-square items-center justify-center"]}>
                {#if set.ready[index]}
                  <img
                    src={aiIconUrl(set.id, index)}
                    alt={name}
                    class={[
                      "aspect-square w-1/2",
                      set.style === "glyph" ? "dark:invert" : "dark:rounded-sm dark:bg-white",
                    ]}
                  />
                {:else}
                  <span class={["text-xs text-surface-600-400"]}>아직 없음</span>
                {/if}
              </div>
              <div class={["flex h-9 items-stretch border-t border-surface-200-800"]}>
                <span class={["flex min-w-0 flex-1 items-center px-2 text-xs"]}
                  ><span class={["truncate"]}>{name}</span></span
                >
                {#if set.ready[index]}
                  {#if set.style === "glyph"}
                    <button
                      type="button"
                      class={[
                        "shrink-0 border-l border-surface-200-800 px-2 text-xs -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
                      ]}
                      onclick={() => onCopy(index)}
                      >{copied === index ? "복사됨" : "SVG 복사"}</button
                    >
                  {:else}
                    <a
                      class={[
                        "flex shrink-0 items-center border-l border-surface-200-800 px-2 text-xs hover:bg-surface-100-900",
                      ]}
                      href={aiIconUrl(set.id, index)}
                      download={`${name}.png`}>PNG 받기</a
                    >
                  {/if}
                {/if}
              </div>
            </li>
          {/each}
        </ul>

        <div class={["flex flex-col gap-2 px-3 py-4 text-sm"]}>
          <button
            type="button"
            class={[button, "bg-surface-950-50 text-surface-50-950 hover:bg-surface-800-200"]}
            onclick={onSave}
            disabled={saved}
          >
            {saved ? "작업창 목록에 넣었습니다" : "무늬 작업창 목록에 넣기"}
          </button>
          <p class={["text-xs text-surface-700-300"]}>
            이 브라우저의 무늬 작업창(만들기 탭의 내 AI 세트)에 들어갑니다. PowerPoint 작업창에서는
            아래 주소를 만들기 탭의 "공유 주소 붙여 넣기"에 넣으세요.
          </p>
          <input
            readonly
            aria-label="공유 주소"
            class={["h-9 border border-surface-200-800 bg-surface-50-950 px-2 text-xs"]}
            value={shareUrl}
            onfocus={(event) => event.currentTarget.select()}
          />
          {#if error}
            <p role="alert" class={["text-xs text-error-700-300"]}>{error}</p>
          {/if}
        </div>

        <details class={["border-t border-surface-200-800 px-3 py-3 text-sm"]}>
          <summary class={["cursor-pointer text-xs text-surface-700-300"]}>이 세트 신고하기</summary
          >
          {#if reported}
            <p role="status" class={["pt-2 text-xs"]}>신고했습니다. 살펴보겠습니다.</p>
          {:else}
            <form
              class={["flex flex-col gap-2 pt-2"]}
              onsubmit={(event) => {
                event.preventDefault();
                onReport(reason);
              }}
            >
              <label class={["flex flex-col gap-1"]}>
                <span class={["text-xs text-surface-700-300"]}>까닭 (선택)</span>
                <textarea
                  class={[
                    "h-20 resize-none border border-surface-200-800 bg-surface-50-950 p-2 text-sm",
                  ]}
                  maxlength={aiLimits.reason}
                  bind:value={reason}></textarea>
              </label>
              <button type="submit" class={[button, "border border-surface-950-50"]}
                >신고하기</button
              >
            </form>
          {/if}
        </details>
        <p class={["border-t border-surface-200-800 px-3 py-3 text-xs text-surface-700-300"]}>
          이 세트는 무늬 사용자가 Cloudflare Workers AI로 만든 것입니다.
          <a class={["underline"]} href={resolve("/privacy")}>개인정보처리방침</a>
        </p>
      </section>
    {/if}
  </main>
</div>
