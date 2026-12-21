<!-- @component 공유 AI 세트: 주제와 아이콘 8개, 칸마다 복사(단색 SVG)나 받기(컬러 PNG), 작업창 목록에 넣기, 신고. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { aiIconUrl, aiLimits, type AiSet } from "#lib/entities/ai-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";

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
          <span class={["shrink-0 text-xs text-surface-700-300"]}
            >{t(set.style === "glyph" ? "ai.glyph" : "ai.color")} · {t("count", {
              count: set.names.length,
            })}</span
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
                    src={aiIconUrl(set.id, index, set.versions[index])}
                    alt={name}
                    class={[
                      "aspect-square w-1/2",
                      set.style === "glyph" ? "dark:invert" : "dark:rounded-sm dark:bg-white",
                    ]}
                  />
                {:else}
                  <span class={["text-xs text-surface-600-400"]}>{t("shared.notYet")}</span>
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
                      >{copied === index ? t("insert.copied") : t("insert.copy")}</button
                    >
                  {:else}
                    <a
                      class={[
                        "flex shrink-0 items-center border-l border-surface-200-800 px-2 text-xs hover:bg-surface-100-900",
                      ]}
                      href={aiIconUrl(set.id, index, set.versions[index])}
                      download={`${name}.png`}>{t("shared.downloadPng")}</a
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
            {saved ? t("shared.saved") : t("shared.save")}
          </button>
          <p class={["text-xs text-surface-700-300"]}>
            {t("shared.saveNote")}
          </p>
          <input
            readonly
            aria-label={t("ai.shareUrl")}
            class={["h-9 border border-surface-200-800 bg-surface-50-950 px-2 text-xs"]}
            value={shareUrl}
            onfocus={(event) => event.currentTarget.select()}
          />
          {#if error}
            <p role="alert" class={["text-xs text-error-700-300"]}>{error}</p>
          {/if}
        </div>

        <details class={["border-t border-surface-200-800 px-3 py-3 text-sm"]}>
          <summary class={["cursor-pointer text-xs text-surface-700-300"]}
            >{t("shared.reportOpen")}</summary
          >
          {#if reported}
            <p role="status" class={["pt-2 text-xs"]}>{t("ai.reported")}</p>
          {:else}
            <form
              class={["flex flex-col gap-2 pt-2"]}
              onsubmit={(event) => {
                event.preventDefault();
                onReport(reason);
              }}
            >
              <label class={["flex flex-col gap-1"]}>
                <span class={["text-xs text-surface-700-300"]}>{t("ai.reason")}</span>
                <textarea
                  class={[
                    "h-20 resize-none border border-surface-200-800 bg-surface-50-950 p-2 text-sm",
                  ]}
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
