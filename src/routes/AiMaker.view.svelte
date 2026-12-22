<!-- @component 만들기 탭: 주제 하나와 갈래(단색 SVG·컬러 PNG, 심볼 토글)를 고르고 만들기(반짝이)를 한 번 누르면 Workers AI가 이름 8개를 정하고 칸을 그린다. 칸은 끝나는 대로 하나씩 보이고 그 전에는 칸마다 진행 심볼을 둔다. 마음에 들지 않는 칸은 골라 이름을 바꿔 다시 그린다. 아래 넣기 판으로 넣거나 복사한다. 기억하는 세트와 공유 주소로 더하기도 여기 있다. 이름표는 심볼이고 뜻은 툴팁에 두며, 글은 정보(주제, 이름, 남은 장수)와 실패만 쓴다. 개인정보 안내는 이 기기에서 처음 한 번만 글로 보이고, 그 뒤로는 정보 심볼의 툴팁과 링크다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import type { AiQuota, AiSet, AiStyle, SavedAiSet } from "#lib/entities/ai-set/index.js";
  import { aiLimits } from "#lib/entities/ai-set/index.js";
  import type { BackgroundShape, IconLook } from "#lib/entities/icon-set/index.js";
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import AiCells from "./AiCells.view.svelte";
  import type { AiCell } from "./ai-maker.svelte.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";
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

  /** 갈래 토글. 찾기 탭의 디자인 거르기와 같은 심볼(채운 원, 컬러 원)이다. */
  const styles: { value: AiStyle; label: MessageKey; note: MessageKey; glyph: GlyphName }[] = [
    { value: "glyph", label: "ai.glyph", note: "ai.glyphNote", glyph: "look-fill" },
    { value: "color", label: "ai.color", note: "ai.colorNote", glyph: "look-color" },
  ];
  const styleOf = (value: AiStyle) => styles.find((option) => option.value === value) ?? styles[0];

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

  /** 칸 이름(툴팁). 이름을 정하기 전에는 몇 번째 칸인지만 말한다. */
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
  const quotaTitle = $derived(quota ? t("ai.quota", { left: quota.left, limit: quota.limit }) : "");
  const short = $derived(quota !== null && quota.left < costs.set);
  /** 만들기 단추의 툴팁. 오늘 몫이 모자라면 그 까닭이다. */
  const makeTitle = $derived(
    short && quota
      ? t("ai.notEnough", { left: quota.left, cost: costs.set })
      : t("ai.make", { cost: costs.set }),
  );
  /** 이름을 정하거나 아직 그리는 칸이 있으면 그리는 중이다. */
  const drawing = $derived(
    busy === "create" || cells.some((cell) => cell.state === "waiting" || cell.state === "drawing"),
  );
  /** 화면 읽기에만 알리는 진행. */
  const progress = $derived(
    busy === "create"
      ? t("aiSketch.planning")
      : drawing
        ? t("aiSketch.drawing", { done, count: cells.length })
        : "",
  );

  /** 개인정보 안내를 이 기기에서 본 적이 있는지. 처음 한 번만 글로 보인다. */
  const noticeKey = "munui.aiNotice";
  let noticeSeen = $state(readNotice());
  function readNotice(): boolean {
    try {
      return localStorage.getItem(noticeKey) === "1";
    } catch {
      return false;
    }
  }
  function seeNotice(): void {
    if (noticeSeen) return;
    noticeSeen = true;
    try {
      localStorage.setItem(noticeKey, "1");
    } catch {
      // 저장하지 못하면 다음에 한 번 더 보인다.
    }
  }
  const field =
    "h-10 w-full border-0 bg-surface-50-950 px-3 text-sm -outline-offset-2 placeholder:text-surface-600-400 focus-visible:outline-2 focus-visible:outline-surface-950-50";
  const button =
    "flex h-10 items-center justify-center px-3 text-sm -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent disabled:bg-surface-100-900 disabled:text-surface-500";
  /** 머리줄의 네모난 심볼 단추. */
  const square =
    "flex w-11 shrink-0 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-ai-hover focus-visible:outline-2 focus-visible:outline-accent";
</script>

{#snippet lookSettings()}
  <div class={["grid h-10 grid-cols-5 gap-px bg-line-division"]}>
    {#each backgrounds as background (background.value)}
      <label
        title={t(background.label)}
        class={[
          "relative flex items-center justify-center -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent has-checked:has-focus-visible:outline-on-tone",
          look.background === background.value
            ? "bg-accent-mid text-on-tone"
            : "bg-surface-50-950 text-surface-600-400 hover:bg-accent-hover",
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
    <label
      class={["flex items-center justify-center bg-surface-50-950"]}
      title={t("background.color")}
    >
      <span class={["sr-only"]}>{t("background.color")}</span>
      <input
        type="color"
        class={["swatch h-5 w-8", look.background === "none" ? "opacity-25" : "cursor-pointer"]}
        value={look.backgroundColor}
        disabled={look.background === "none"}
        oninput={(event) => onLook({ backgroundColor: event.currentTarget.value })}
      />
    </label>
  </div>
{/snippet}

<div class={["@container/pane flex h-full flex-col bg-surface-50-950 text-surface-950-50"]}>
  {#if showing}
    {const shownStyle = $derived(styleOf(current?.style ?? style))}
    <header class={["flex h-11 items-stretch border-b border-line-structure"]}>
      <button
        type="button"
        aria-label={t("ai.closeSet")}
        title={t("ai.closeSet")}
        class={[square, "border-s-0 border-e"]}
        onclick={onClose}
      >
        <Glyph name="close" />
      </button>
      <h2 class={["flex min-w-0 flex-1 items-center gap-2 px-3 text-sm font-semibold"]}>
        <span class={["truncate"]}>{current?.topic ?? topic}</span>
        <span
          role="img"
          aria-label={styleTitle(shownStyle.value)}
          title={styleTitle(shownStyle.value)}
          class={["shrink-0 text-surface-700-300"]}
        >
          <Glyph name={shownStyle.glyph} size="size-4" />
        </span>
        <span
          class={[
            "ms-auto flex shrink-0 items-center gap-1 text-xs font-normal text-surface-700-300 tabular-nums",
          ]}
        >
          {#if drawing}<Glyph name="spinner" size="size-3.5" spin />{/if}
          {done}/{cells.length}
        </span>
      </h2>
      {#if current}
        <button
          type="button"
          aria-label={t("ai.copyLink")}
          title={t("ai.copyLink")}
          class={[square]}
          onclick={onCopyLink}
        >
          <Glyph name={linkCopied ? "check" : "link"} />
        </button>
      {/if}
      {#if current && !current.mine}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={t("ai.report")}
          title={t("ai.report")}
          class={[square]}
          onclick={() => reportBox?.showModal()}
        >
          <Glyph name="flag" />
        </button>
      {/if}
    </header>

    <div class={["flex min-h-0 flex-1 flex-col @3xl/pane:flex-row"]}>
      <main class={["min-h-[min(9rem,40%)] min-w-0 flex-1 overflow-y-auto [scrollbar-width:none]"]}>
        <section aria-label={t("grid.label")}>
          <AiCells
            {cells}
            label={cellLabel}
            caption={(index) => current?.names[index] ?? ""}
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
          {const redrawLabel = $derived(
            redrawing === selected
              ? t("aiRedraw.busy")
              : renamed
                ? t("aiRedraw.rename", { cost: costs.redraw })
                : t("aiRedraw.again", { cost: costs.redraw }),
          )}
          <form
            class={[
              // 칸이 많아 아래로 밀려도 보이게 스크롤 영역 바닥에 붙인다. 격자 뒤에 오므로 고를 때 칸이 움직이지 않는다.
              "sticky bottom-0 z-10 flex h-10 items-stretch border-y border-line-division bg-surface-50-950",
            ]}
            onsubmit={(event) => {
              event.preventDefault();
              if (selected !== null && canRedraw) onRedraw(selected, rename);
            }}
          >
            <label class={["min-w-0 flex-1"]} title={t("aiRedraw.name")}>
              <span class={["sr-only"]}>{t("aiRedraw.name")}</span>
              <input class={[field, "h-full"]} maxlength={aiLimits.name} bind:value={rename} />
            </label>
            <button
              type="submit"
              aria-label={redrawLabel}
              title={redrawLabel}
              class={[
                button,
                "h-full w-14 shrink-0 gap-1 border-s border-line-division px-0 hover:bg-ai-hover",
              ]}
              disabled={!canRedraw}
            >
              {#if redrawing === selected}
                <Glyph name="spinner" spin />
              {:else}
                <Glyph name={renamed ? "rename" : "redraw"} />
                <span aria-hidden="true" class={["text-xs tabular-nums"]}>{costs.redraw}</span>
              {/if}
            </button>
          </form>
        {/if}
        <p role="status" class={["sr-only"]}>{progress}</p>
        {#if failed.length > 0}
          <div role="alert" class={["flex items-stretch text-xs"]}>
            <span class={["flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-error-700-300"]}>
              <Glyph name="alert" size="size-4" />
              <span>
                {t("ai.failedCells", { count: failed.length })}
                {failed[0].state === "failed" ? failed[0].error : ""}
              </span>
            </span>
            {#if current?.mine}
              <button
                type="button"
                aria-label={t("ai.redraw")}
                title={t("ai.redraw")}
                class={[square, "min-h-10"]}
                onclick={onRetry}
              >
                <Glyph name="redraw" />
              </button>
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
    </div>
  {:else}
    <form
      class={["mx-auto flex w-full max-w-xl flex-col border-line-division @xl/pane:border-x"]}
      onsubmit={(event) => {
        event.preventDefault();
        seeNotice();
        onMake();
      }}
    >
      <header class={["flex h-11 items-stretch border-b border-line-structure"]}>
        <label class={["min-w-0 flex-1"]}>
          <span class={["sr-only"]}>{t("ai.topic")}</span>
          <input
            class={[field, "h-full text-base"]}
            placeholder={t("ai.topicPlaceholder")}
            maxlength={aiLimits.topic}
            value={topic}
            oninput={(event) => onTopic(event.currentTarget.value)}
          />
        </label>
        {#if quota}
          <!-- 오늘 남은 장수. 정보라 숫자로 두고 뜻은 툴팁에 둔다. -->
          <span
            title={quotaTitle}
            class={[
              "flex shrink-0 items-center px-2 text-xs tabular-nums",
              short ? "text-error-700-300" : "text-surface-700-300",
            ]}
          >
            <span class={["sr-only"]}>{quotaTitle}</span>
            <span aria-hidden="true">{quota.left}/{quota.limit}</span>
          </span>
        {/if}
        <a
          class={[square]}
          href={resolve("/privacy")}
          target="_blank"
          rel="noreferrer"
          aria-label={t("footer.privacy")}
          title={t("ai.notice")}
        >
          <Glyph name="info" />
        </a>
      </header>

      <div class={["grid h-10 grid-cols-4 gap-px border-b border-line-division bg-line-division"]}>
        <div
          role="radiogroup"
          aria-label={t("ai.styleLabel")}
          class={["col-span-2 grid grid-cols-2 gap-px"]}
        >
          {#each styles as option (option.value)}
            <label
              title={`${t(option.label)} · ${t(option.note)}`}
              class={[
                "relative flex cursor-pointer items-center justify-center -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent has-checked:has-focus-visible:outline-on-tone",
                style === option.value
                  ? "bg-ai-mid text-on-tone"
                  : "bg-surface-50-950 text-surface-600-400 hover:bg-ai-hover",
              ]}
            >
              <input
                type="radio"
                name="ai-style"
                aria-label={t(option.label)}
                class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
                value={option.value}
                checked={style === option.value}
                onchange={() => onStyle(option.value)}
              />
              <Glyph name={option.glyph} />
            </label>
          {/each}
        </div>
        <button
          type="submit"
          aria-label={t("ai.make", { cost: costs.set })}
          title={makeTitle}
          class={[
            // AI색 면 위라 포커스 테두리는 면과 대비되는 종이색이다.
            button.replace("focus-visible:outline-accent", "focus-visible:outline-on-tone"),
            "col-span-2 h-full gap-1.5 bg-ai text-on-tone hover:bg-ai-mid",
          ]}
          disabled={!canMake}
        >
          {#if busy === "create"}
            <Glyph name="spinner" spin />
          {:else}
            <Glyph name="spark" />
            <span aria-hidden="true" class={["text-xs tabular-nums"]}>{costs.set}</span>
          {/if}
        </button>
      </div>
    </form>

    <main
      class={[
        "mx-auto min-h-0 w-full max-w-xl flex-1 overflow-y-auto border-line-division [scrollbar-width:none] @xl/pane:border-x",
      ]}
    >
      {#if !noticeSeen}
        <!-- 처음 한 번만 보이는 개인정보 안내. 닫거나 한 번 만들면 이 기기에서 다시 보이지 않는다. -->
        <div class={["flex items-start border-b border-line-division"]}>
          <p class={["flex-1 py-2 ps-3 text-xs text-surface-700-300"]}>
            {t("ai.notice")}
            <a class={["underline"]} href={resolve("/privacy")} target="_blank" rel="noreferrer">
              {t("footer.privacy")}
            </a>
          </p>
          <button
            type="button"
            aria-label={t("close")}
            title={t("close")}
            class={[
              "flex size-10 shrink-0 items-center justify-center text-surface-700-300 -outline-offset-2 hover:bg-ai-hover focus-visible:outline-2 focus-visible:outline-accent",
            ]}
            onclick={seeNotice}
          >
            <Glyph name="close" size="size-4" />
          </button>
        </div>
      {/if}
      {#if error}
        <p role="alert" class={["px-3 py-2 text-xs text-error-700-300"]}>{error}</p>
      {/if}
      <section aria-label={t("ai.saved")} class={["flex flex-col"]}>
        <form
          class={["flex h-10 border-b border-line-division"]}
          onsubmit={(event) => {
            event.preventDefault();
            onAddShared(shared);
            shared = "";
          }}
        >
          <span
            aria-hidden="true"
            title={t("ai.saved")}
            class={["flex w-10 shrink-0 items-center justify-center text-surface-700-300"]}
          >
            <Glyph name="layers" size="size-4" />
          </span>
          <label class={["min-w-0 flex-1"]}>
            <span class={["sr-only"]}>{t("ai.shareUrl")}</span>
            <input
              class={[field, "h-full ps-0 text-xs"]}
              placeholder={t("ai.sharePlaceholder")}
              bind:value={shared}
            />
          </label>
          <button
            type="submit"
            aria-label={busy === "open" ? t("ai.receiving") : t("ai.add")}
            title={busy === "open" ? t("ai.receiving") : t("ai.add")}
            class={[button, "w-10 shrink-0 border-s border-line-division px-0 hover:bg-ai-hover"]}
            disabled={!shared.trim() || busy !== null}
          >
            <Glyph name={busy === "open" ? "spinner" : "plus"} spin={busy === "open"} />
          </button>
        </form>
        {#if saved.length > 0}
          <ul class={["divide-y divide-line-hair border-b border-line-division"]}>
            {#each saved as item (item.id)}
              {const itemStyle = $derived(styleOf(item.style))}
              <li class={["flex items-stretch"]}>
                <button
                  type="button"
                  class={[
                    "flex h-10 min-w-0 flex-1 items-center gap-2 pe-3 text-sm -outline-offset-2 hover:bg-ai-hover focus-visible:outline-2 focus-visible:outline-accent",
                  ]}
                  disabled={busy !== null}
                  onclick={() => onOpen(item.id)}
                >
                  <span
                    title={styleTitle(item.style)}
                    class={["flex w-10 shrink-0 justify-center text-surface-700-300"]}
                  >
                    <Glyph name={itemStyle.glyph} size="size-4" />
                    <span class={["sr-only"]}>{styleTitle(item.style)}</span>
                  </span>
                  <span class={["truncate"]}>{item.topic}</span>
                </button>
                <button
                  type="button"
                  aria-label={t("ai.forgetItem", { topic: item.topic })}
                  title={t("ai.forget")}
                  class={[square, "w-10 text-surface-700-300"]}
                  onclick={() => onForget(item.id)}
                >
                  <Glyph name="close" size="size-4" />
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    </main>
  {/if}
</div>

<dialog
  bind:this={reportBox}
  aria-labelledby="ai-report-title"
  class={[
    "m-auto w-[calc(100%-1.5rem)] max-w-sm border border-line-structure bg-surface-50-950 text-surface-950-50 shadow-xl backdrop:bg-surface-950/30 backdrop:backdrop-blur-sm",
  ]}
  onclick={(event) => {
    if (event.target === reportBox) reportBox.close();
  }}
>
  <div class={["flex h-11 items-stretch border-b border-line-structure"]}>
    <h2 id="ai-report-title" class={["flex flex-1 items-center px-3 text-sm font-semibold"]}>
      {t("ai.reportTitle")}
    </h2>
    <button
      type="button"
      aria-label={t("close")}
      title={t("close")}
      class={[
        "flex w-11 items-center justify-center border-l border-line-division -outline-offset-2 hover:bg-ai-hover focus-visible:outline-2 focus-visible:outline-accent",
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
      <button type="submit" class={[button, "bg-surface-950-50 text-surface-50-950"]}>
        {t("ai.reportSend")}
      </button>
    </form>
  {/if}
</dialog>
