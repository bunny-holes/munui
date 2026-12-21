<!-- @component 만들기 탭: 주제 하나와 갈래(단색 SVG·컬러 PNG)를 고르고 "만들기"를 한 번 누르면 Workers AI가 이름 8개를 정하고 칸을 그린다. 칸은 끝나는 대로 하나씩 보이고 그 전에는 칸마다 진행 표시를 둔다. 마음에 들지 않는 칸은 골라 이름을 바꿔 다시 그린다. 아래 넣기 판으로 넣거나 복사한다. 기억하는 세트와 공유 주소로 더하기도 여기 있다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import type { AiQuota, AiSet, AiStyle, SavedAiSet } from "#lib/entities/ai-set/index.js";
  import { aiLimits } from "#lib/entities/ai-set/index.js";
  import type { BackgroundShape, IconLook } from "#lib/entities/icon-set/index.js";
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import AiCells from "./AiCells.view.svelte";
  import type { AiCell } from "./ai-maker.svelte.js";
  import Glyph from "./Glyph.view.svelte";
  import InsertPanel from "./InsertPanel.view.svelte";

  type Props = {
    topic: string;
    style: AiStyle;
    quota: AiQuota | null;
    /** 일마다 쓰는 그림 장수. */
    costs: AiQuota["costs"];
    /** 기다리는 일: 세트 만들기(이름 정하기), 공유 세트 받기. */
    busy: "create" | "open" | null;
    error: string | null;
    saved: SavedAiSet[];
    current: AiSet | null;
    cells: AiCell[];
    selected: number | null;
    done: number;
    canMake: boolean;
    reported: boolean;
    linkCopied: boolean;
    /** 다시 그리는 칸. */
    redrawing: number | null;
    canRedraw: boolean;
    /** 칸의 그림 주소. 아직 없으면 빈 그림. */
    cellUrl: (index: number) => string;
    look: IconLook;
    /** 고른 칸에 색과 배경을 입힌 그림의 data URL. */
    preview: string | null;
    canInsert: boolean;
    insertBusy: boolean;
    insertError: string | null;
    copied: boolean;
    onTopic: (topic: string) => void;
    onStyle: (style: AiStyle) => void;
    onMake: () => void;
    onOpen: (id: string) => void;
    onForget: (id: string) => void;
    onAddShared: (text: string) => void;
    onClose: () => void;
    onSelect: (index: number) => void;
    onPick: (index: number) => void;
    onRetry: () => void;
    /** 칸을 다시 그린다. 이름이 칸 이름과 다르면 이름을 바꿔 그린다. */
    onRedraw: (index: number, name: string) => void;
    onReport: (reason: string) => void;
    onCopyLink: () => void;
    onLook: (change: Partial<IconLook>) => void;
    onInsert: () => void;
    onCopy: () => void;
  };

  let {
    topic,
    style,
    quota,
    costs,
    busy,
    error,
    saved,
    current,
    cells,
    selected,
    done,
    canMake,
    reported,
    linkCopied,
    redrawing,
    canRedraw,
    cellUrl,
    look,
    preview,
    canInsert,
    insertBusy,
    insertError,
    copied,
    onTopic,
    onStyle,
    onMake,
    onOpen,
    onForget,
    onAddShared,
    onClose,
    onSelect,
    onPick,
    onRetry,
    onRedraw,
    onReport,
    onCopyLink,
    onLook,
    onInsert,
    onCopy,
  }: Props = $props();

  const styles: { value: AiStyle; label: MessageKey; note: MessageKey }[] = [
    { value: "glyph", label: "ai.glyph", note: "ai.glyphNote" },
    { value: "color", label: "ai.color", note: "ai.colorNote" },
  ];

  /** 넣기 판의 배경. 찾기 탭과 같은 도형이다. */
  const backgrounds: { value: BackgroundShape; label: MessageKey; shape: string }[] = [
    { value: "none", label: "background.none", shape: "border border-dashed border-current" },
    { value: "square", label: "background.square", shape: "bg-current" },
    { value: "rounded", label: "background.rounded", shape: "rounded-[20%] bg-current" },
    { value: "circle", label: "background.circle", shape: "rounded-full bg-current" },
  ];

  let shared = $state("");
  let reportBox: HTMLDialogElement | undefined = $state();
  let reportReason = $state("");

  /** 칸 이름. 이름을 정하기 전에는 몇 번째 칸인지만 보인다. */
  const cellLabel = (index: number) =>
    current?.names[index] ?? t("ai.cellNumber", { n: index + 1 });
  const failed = $derived(cells.filter((cell) => cell.state === "failed"));
  /** 고른 칸의 새 이름. 칸을 바꾸면 그 칸 이름으로 돌아간다. */
  let rename = $derived(selected === null ? "" : (current?.names[selected] ?? ""));
  const renamed = $derived(
    selected !== null &&
      rename.trim() !== "" &&
      rename.trim().replace(/\s+/g, " ") !== current?.names[selected],
  );
  /** 세트 화면: 연 세트가 있거나, 만들기를 눌러 이름을 정하는 중. */
  const showing = $derived(current !== null || busy === "create");
  const styleTitle = (value: AiStyle) => t(value === "glyph" ? "ai.glyphShort" : "ai.colorShort");
  const field =
    "h-10 w-full border-0 bg-surface-50-950 px-3 text-sm -outline-offset-2 placeholder:text-surface-600-400 focus-visible:outline-2 focus-visible:outline-surface-950-50";
  const button =
    "flex h-10 items-center justify-center px-3 text-sm -outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:bg-surface-100-900 disabled:text-surface-500";
</script>

{#snippet lookSettings()}
  <div class={["grid h-10 grid-cols-6 gap-px border-t border-surface-200-800 bg-surface-200-800"]}>
    <span class={["flex items-center bg-surface-50-950 px-3 text-xs text-surface-700-300"]}
      >{t("background.label")}</span
    >
    {#each backgrounds as background (background.value)}
      <label
        title={t(background.label)}
        class={[
          "relative flex items-center justify-center -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-surface-500",
          look.background === background.value
            ? "bg-surface-950-50 text-surface-50-950"
            : "bg-surface-50-950 text-surface-600-400 hover:bg-surface-100-900",
        ]}
      >
        <input
          type="radio"
          name="ai-background"
          aria-label={t(background.label)}
          class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
          value={background.value}
          checked={look.background === background.value}
          onchange={() => onLook({ background: background.value })}
        />
        <span aria-hidden="true" class={["size-4", background.shape]}></span>
      </label>
    {/each}
    <label class={["flex items-center justify-center bg-surface-50-950"]}>
      <span class={["sr-only"]}>{t("background.color")}</span>
      <input
        type="color"
        title={t("background.color")}
        class={["swatch h-5 w-8", look.background === "none" ? "opacity-25" : "cursor-pointer"]}
        value={look.backgroundColor}
        disabled={look.background === "none"}
        oninput={(event) => onLook({ backgroundColor: event.currentTarget.value })}
      />
    </label>
  </div>
{/snippet}

<div class={["flex h-full flex-col bg-surface-50-950 text-surface-950-50"]}>
  {#if showing}
    <header class={["flex h-11 items-stretch border-b border-surface-950-50"]}>
      <button
        type="button"
        aria-label={t("ai.closeSet")}
        title={t("ai.closeSet")}
        class={[
          "flex w-11 shrink-0 items-center justify-center border-r border-surface-200-800 -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
        ]}
        onclick={onClose}
      >
        <Glyph name="close" />
      </button>
      <h2 class={["flex min-w-0 flex-1 items-center gap-2 px-3 text-sm font-semibold"]}>
        <span class={["truncate"]}>{current?.topic ?? topic}</span>
        <span class={["shrink-0 text-xs font-normal text-surface-700-300"]}
          >{styleTitle(current?.style ?? style)} · {done}/{cells.length}</span
        >
      </h2>
      {#if current}
        <button
          type="button"
          title={t("ai.copyLink")}
          class={[
            "shrink-0 border-l border-surface-200-800 px-3 text-xs -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
          ]}
          onclick={onCopyLink}
        >
          {linkCopied ? t("insert.copied") : t("ai.share")}
        </button>
      {/if}
      {#if current && !current.mine}
        <button
          type="button"
          aria-haspopup="dialog"
          class={[
            "shrink-0 border-l border-surface-200-800 px-3 text-xs -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
          ]}
          onclick={() => reportBox?.showModal()}
        >
          {t("ai.report")}
        </button>
      {/if}
    </header>

    <main class={["min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]"]}>
      <section aria-label={t("grid.label")}>
        <AiCells
          {cells}
          label={cellLabel}
          {selected}
          columns={2}
          {cellUrl}
          fixedColor={(current?.style ?? style) === "color"}
          {onSelect}
          {onPick}
          selectFailed={current?.mine === true}
        />
      </section>
      {#if current?.mine && selected !== null}
        <form
          class={[
            // 칸이 많아 아래로 밀려도 보이게 스크롤 영역 바닥에 붙인다. 격자 뒤에 오므로 고를 때 칸이 움직이지 않는다.
            "sticky bottom-0 z-10 flex h-10 items-stretch border-y border-surface-200-800 bg-surface-50-950",
          ]}
          onsubmit={(event) => {
            event.preventDefault();
            if (selected !== null && canRedraw) onRedraw(selected, rename);
          }}
        >
          <label class={["min-w-0 flex-1"]}>
            <span class={["sr-only"]}>{t("aiRedraw.name")}</span>
            <input
              class={[field, "h-full text-xs"]}
              maxlength={aiLimits.name}
              bind:value={rename}
            />
          </label>
          <button
            type="submit"
            class={[
              button,
              "h-full shrink-0 border-l border-surface-200-800 text-xs hover:bg-surface-100-900",
            ]}
            disabled={!canRedraw}
          >
            {redrawing === selected
              ? t("aiRedraw.busy")
              : renamed
                ? t("aiRedraw.rename", { cost: costs.redraw })
                : t("aiRedraw.again", { cost: costs.redraw })}
          </button>
        </form>
      {/if}
      {#if busy === "create"}
        <p role="status" class={["px-3 py-2 text-xs text-surface-700-300"]}>
          {t("ai.planning")}
        </p>
      {:else if done < cells.length && failed.length === 0 && redrawing === null}
        <p role="status" class={["px-3 py-2 text-xs text-surface-700-300"]}>
          {t("ai.drawing")}
        </p>
      {:else if current?.mine && done === cells.length && selected === null}
        <p class={["px-3 py-2 text-xs text-surface-700-300"]}>{t("ai.doneHint")}</p>
      {/if}
      {#if failed.length > 0}
        <div role="alert" class={["flex items-center justify-between gap-2 px-3 py-2 text-xs"]}>
          <span class={["text-error-700-300"]}>
            {t("ai.failedCells", { count: failed.length })}
            {failed[0].state === "failed" ? failed[0].error : ""}
          </span>
          {#if current?.mine}
            <button
              type="button"
              class={[button, "h-8 shrink-0 bg-surface-950-50 text-surface-50-950"]}
              onclick={onRetry}>{t("ai.redraw")}</button
            >
          {/if}
        </div>
      {/if}
      {#if error}
        <p role="alert" class={["px-3 py-2 text-xs text-error-700-300"]}>{error}</p>
      {/if}
    </main>

    <InsertPanel
      name={selected === null || !current ? null : current.names[selected]}
      {preview}
      {look}
      options={[]}
      values={{}}
      onOption={() => {}}
      {canInsert}
      busy={insertBusy}
      error={insertError}
      {copied}
      {onLook}
      {onInsert}
      {onCopy}
      fixedColor={(current?.style ?? style) === "color"}
      copyLabel={(current?.style ?? style) === "color" ? t("ai.copyPng") : t("insert.copy")}
      settings={(current?.style ?? style) === "glyph" ? lookSettings : undefined}
    />
  {:else}
    <header class={["flex h-11 items-center justify-between border-b border-surface-950-50 px-3"]}>
      <h2 class={["text-sm font-semibold"]}>{t("ai.title")}</h2>
      {#if quota}
        <span class={["text-xs text-surface-700-300 tabular-nums"]}
          >{t("ai.quota", { left: quota.left, limit: quota.limit })}</span
        >
      {/if}
    </header>

    <main class={["min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]"]}>
      <form
        class={["flex flex-col"]}
        onsubmit={(event) => {
          event.preventDefault();
          onMake();
        }}
      >
        <label class={["flex border-b border-surface-200-800"]}>
          <span class={["sr-only"]}>{t("ai.topic")}</span>
          <input
            class={[field]}
            placeholder={t("ai.topicPlaceholder")}
            maxlength={aiLimits.topic}
            value={topic}
            oninput={(event) => onTopic(event.currentTarget.value)}
          />
        </label>

        <div
          role="radiogroup"
          aria-label={t("ai.styleLabel")}
          class={["grid grid-cols-2 gap-px border-b border-surface-200-800 bg-surface-200-800"]}
        >
          {#each styles as option (option.value)}
            <label
              class={[
                "relative flex cursor-pointer flex-col gap-0.5 px-3 py-2 -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-surface-500",
                style === option.value
                  ? "bg-surface-950-50 text-surface-50-950"
                  : "bg-surface-50-950 hover:bg-surface-100-900",
              ]}
            >
              <input
                type="radio"
                name="ai-style"
                class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
                value={option.value}
                checked={style === option.value}
                onchange={() => onStyle(option.value)}
              />
              <span class={["text-sm font-semibold"]}>{t(option.label)}</span>
              <span class={["text-xs opacity-75"]}>{t(option.note)}</span>
            </label>
          {/each}
        </div>

        <button
          type="submit"
          class={[button, "w-full bg-surface-950-50 text-surface-50-950 hover:bg-surface-800-200"]}
          disabled={!canMake}
        >
          {t("ai.make", { cost: costs.set })}
        </button>
      </form>
      {#if quota && quota.left < costs.set}
        <p class={["px-3 py-2 text-xs text-surface-700-300"]}>
          {t("ai.notEnough", { left: quota.left, cost: costs.set })}
        </p>
      {/if}
      {#if error}
        <p role="alert" class={["px-3 py-2 text-xs text-error-700-300"]}>{error}</p>
      {/if}
      <p class={["px-3 py-2 text-xs text-surface-700-300"]}>
        {t("ai.notice")}
        <a class={["underline"]} href={resolve("/privacy")} target="_blank" rel="noreferrer"
          >{t("footer.privacy")}</a
        >
      </p>
      <section aria-labelledby="ai-saved-title" class={["border-t border-surface-950-50"]}>
        <h3 id="ai-saved-title" class={["px-3 pt-3 pb-2 text-xs font-semibold"]}>
          {t("ai.saved")}
        </h3>
        {#if saved.length === 0}
          <p class={["px-3 pb-3 text-xs text-surface-700-300"]}>
            {t("ai.savedEmpty")}
          </p>
        {:else}
          <ul class={["divide-y divide-surface-200-800 border-y border-surface-200-800"]}>
            {#each saved as item (item.id)}
              <li class={["flex items-stretch"]}>
                <button
                  type="button"
                  class={[
                    "flex h-10 min-w-0 flex-1 items-center justify-between gap-2 px-3 text-sm -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
                  ]}
                  disabled={busy !== null}
                  onclick={() => onOpen(item.id)}
                >
                  <span class={["truncate"]}>{item.topic}</span>
                  <span class={["shrink-0 text-xs text-surface-700-300"]}
                    >{styleTitle(item.style)}</span
                  >
                </button>
                <button
                  type="button"
                  aria-label={t("ai.forgetItem", { topic: item.topic })}
                  title={t("ai.forget")}
                  class={[
                    "flex w-10 shrink-0 items-center justify-center border-l border-surface-200-800 -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
                  ]}
                  onclick={() => onForget(item.id)}
                >
                  <Glyph name="close" />
                </button>
              </li>
            {/each}
          </ul>
        {/if}
        <form
          class={["flex border-b border-surface-200-800"]}
          onsubmit={(event) => {
            event.preventDefault();
            onAddShared(shared);
            shared = "";
          }}
        >
          <label class={["min-w-0 flex-1"]}>
            <span class={["sr-only"]}>{t("ai.shareUrl")}</span>
            <input
              class={[field, "text-xs"]}
              placeholder={t("ai.sharePlaceholder")}
              bind:value={shared}
            />
          </label>
          <button
            type="submit"
            class={[button, "shrink-0 border-l border-surface-200-800 hover:bg-surface-100-900"]}
            disabled={!shared.trim() || busy !== null}
          >
            {busy === "open" ? t("ai.receiving") : t("ai.add")}
          </button>
        </form>
      </section>
    </main>
  {/if}
</div>

<dialog
  bind:this={reportBox}
  aria-labelledby="ai-report-title"
  class={[
    "m-auto w-[calc(100%-1.5rem)] max-w-sm border border-surface-950-50 bg-surface-50-950 text-surface-950-50 shadow-xl backdrop:bg-surface-950/30 backdrop:backdrop-blur-sm",
  ]}
  onclick={(event) => {
    if (event.target === reportBox) reportBox.close();
  }}
>
  <div class={["flex h-11 items-stretch border-b border-surface-950-50"]}>
    <h2 id="ai-report-title" class={["flex flex-1 items-center px-3 text-sm font-semibold"]}>
      {t("ai.reportTitle")}
    </h2>
    <button
      type="button"
      aria-label={t("close")}
      title={t("close")}
      class={[
        "flex w-11 items-center justify-center border-l border-surface-200-800 -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
      ]}
      onclick={() => reportBox?.close()}
    >
      <Glyph name="close" />
    </button>
  </div>
  {#if reported}
    <p role="status" class={["px-3 py-6 text-center text-sm"]}>{t("ai.reported")}</p>
  {:else}
    <form
      class={["flex flex-col"]}
      onsubmit={(event) => {
        event.preventDefault();
        onReport(reportReason);
      }}
    >
      <label class={["flex flex-col"]}>
        <span class={["px-3 pt-2 text-xs text-surface-700-300"]}>{t("ai.reason")}</span>
        <textarea
          class={[field, "h-24 resize-none py-2"]}
          maxlength={aiLimits.reason}
          bind:value={reportReason}></textarea>
      </label>
      <button type="submit" class={[button, "bg-surface-950-50 text-surface-50-950"]}
        >{t("ai.reportSend")}</button
      >
    </form>
  {/if}
</dialog>
