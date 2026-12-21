<!-- @component 공유 AI 세트: 주제와 아이콘 8개, 칸마다 복사(단색 SVG)나 받기(컬러 PNG), 작업창 목록에 넣기, 신고. 단추는 심볼이고 뜻은 툴팁에 둔다. 주제, 이름, 공유 주소 같은 정보는 글로 둔다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { aiIconUrl, aiLimits, type AiSet } from "#lib/entities/ai-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph from "../../Glyph.view.svelte";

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
  /** 칸 이름 옆의 네모난 심볼 단추. */
  const square =
    "flex w-9 shrink-0 items-center justify-center border-s border-surface-200-800 -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500";
  const styleName = $derived(set ? t(set.style === "glyph" ? "ai.glyph" : "ai.color") : "");
</script>

<div class={["min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <main class={["mx-auto flex max-w-2xl flex-col border-x border-surface-200-800"]}>
    <header class={["flex h-11 items-center justify-between border-b border-surface-950-50 px-3"]}>
      <a class={["text-sm font-semibold"]} href={resolve("/")}>{t("brand")}</a>
      <span class={["text-xs text-surface-700-300"]}>{t("shared.kind")}</span>
    </header>

    {#if failure}
      <p role="alert" class={["px-3 py-10 text-center text-sm"]}>{failure}</p>
    {:else if !set}
      <p class={["px-3 py-10 text-center text-sm text-surface-700-300"]}>{t("shared.loading")}</p>
    {:else}
      <section aria-labelledby="set-title" class={["flex flex-col"]}>
        <div class={["flex items-baseline justify-between gap-2 px-3 py-4"]}>
          <h1 id="set-title" class={["h3"]}>{set.topic}</h1>
          <span class={["flex shrink-0 items-center gap-1.5 text-xs text-surface-700-300"]}>
            <span role="img" aria-label={styleName} title={styleName}>
              <Glyph name={set.style === "glyph" ? "look-fill" : "look-color"} size="size-4" />
            </span>
            {t("count", { count: set.names.length })}
          </span>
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
                    src={aiIconUrl(set.id, index, set.versions[index])}
                    alt={name}
                    class={[
                      "aspect-square w-1/2",
                      set.style === "glyph" ? "dark:invert" : "dark:rounded-sm dark:bg-white",
                    ]}
                  />
                {:else}
                  <span
                    role="img"
                    aria-label={t("shared.notYet")}
                    title={t("shared.notYet")}
                    class={["size-8 border border-dashed border-surface-400-600"]}
                  ></span>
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
                      aria-label={copied === index ? t("insert.copied") : t("insert.copy")}
                      title={t("insert.copy")}
                      class={[square]}
                      onclick={() => onCopy(index)}
                    >
                      <Glyph name={copied === index ? "check" : "copy"} size="size-4" />
                    </button>
                  {:else}
                    <a
                      aria-label={t("shared.downloadPng")}
                      title={t("shared.downloadPng")}
                      class={[square]}
                      href={aiIconUrl(set.id, index, set.versions[index])}
                      download={`${name}.png`}
                    >
                      <Glyph name="download" size="size-4" />
                    </a>
                  {/if}
                {/if}
              </div>
            </li>
          {/each}
        </ul>

        <div class={["flex h-11 items-stretch border-b border-surface-200-800"]}>
          <span
            aria-hidden="true"
            class={["flex w-10 shrink-0 items-center justify-center text-surface-700-300"]}
          >
            <Glyph name="link" size="size-4" />
          </span>
          <input
            readonly
            aria-label={t("ai.shareUrl")}
            title={t("ai.shareUrl")}
            class={[
              "min-w-0 flex-1 bg-surface-50-950 text-xs -outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500",
            ]}
            value={shareUrl}
            onfocus={(event) => event.currentTarget.select()}
          />
          <button
            type="button"
            aria-label={saved ? t("shared.saved") : t("shared.save")}
            title={saved ? t("shared.saved") : `${t("shared.save")} · ${t("shared.saveNote")}`}
            class={[
              button,
              "w-14 shrink-0 bg-surface-950-50 px-0 text-surface-50-950 hover:bg-surface-800-200 disabled:bg-surface-100-900 disabled:text-surface-950-50",
            ]}
            onclick={onSave}
            disabled={saved}
          >
            <Glyph name={saved ? "check" : "layers"} />
          </button>
        </div>
        {#if error}
          <p role="alert" class={["px-3 py-2 text-xs text-error-700-300"]}>{error}</p>
        {/if}

        <details class={["group border-b border-surface-200-800 text-sm"]}>
          <summary
            aria-label={t("shared.reportOpen")}
            title={t("shared.reportOpen")}
            class={[
              "flex h-10 w-10 cursor-pointer list-none items-center justify-center text-surface-700-300 -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500 [&::-webkit-details-marker]:hidden",
            ]}
          >
            <Glyph name="flag" size="size-4" />
          </summary>
          {#if reported}
            <p role="status" class={["px-3 pb-3 text-xs"]}>{t("ai.reported")}</p>
          {:else}
            <form
              class={["flex flex-col gap-2 px-3 pb-3"]}
              onsubmit={(event) => {
                event.preventDefault();
                onReport(reason);
              }}
            >
              <label class={["flex flex-col"]}>
                <span class={["sr-only"]}>{t("ai.reason")}</span>
                <textarea
                  class={[
                    "h-20 resize-none border border-surface-200-800 bg-surface-50-950 p-2 text-sm placeholder:text-surface-600-400",
                  ]}
                  placeholder={t("ai.reason")}
                  maxlength={aiLimits.reason}
                  bind:value={reason}></textarea>
              </label>
              <button type="submit" class={[button, "border border-surface-950-50"]}
                >{t("ai.reportSend")}</button
              >
            </form>
          {/if}
        </details>
        <p class={["border-t border-surface-200-800 px-3 py-3 text-xs text-surface-700-300"]}>
          {t("shared.madeWith")}
          <a class={["underline"]} href={resolve("/privacy")}>{t("footer.privacy")}</a>
        </p>
      </section>
    {/if}
  </main>
</div>
