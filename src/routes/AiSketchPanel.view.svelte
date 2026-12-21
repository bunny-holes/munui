<!-- @component 찾기 탭의 AI 안 판: 검색어 하나로 그린 안 4개. 칸은 끝나는 대로 하나씩 보이고, 고르면 아래 넣기 판이 다른 아이콘처럼 색·배경을 입혀 넣거나 복사한다. 단색이 기본이고 컬러로 바꿔 다시 그릴 수 있다. 머리줄 한 줄에 반짝이와 검색어, 남은 장수(그리는 중이면 다 된 칸 수), 갈래 심볼 토글, 다시 그리기, 닫기를 둔다. 뜻은 툴팁에 둔다. -->
<script lang="ts">
  import type { AiQuota, AiStyle } from "#lib/entities/ai-set/index.js";
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import AiCells from "./AiCells.view.svelte";
  import type { AiCell } from "./ai-maker.svelte.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";

  type Props = {
    query: string;
    /** 다음에 그릴 갈래. */
    style: AiStyle;
    /** 지금 칸들을 그린 갈래. */
    drawnStyle: AiStyle;
    cells: AiCell[];
    busy: boolean;
    error: string | null;
    quota: AiQuota | null;
    cost: number;
    canDraw: boolean;
    selected: number | null;
    cellUrl: (index: number) => string;
    onStyle: (style: AiStyle) => void;
    onDraw: () => void;
    onClose: () => void;
    onSelect: (index: number) => void;
    onPick: (index: number) => void;
  };

  let {
    query,
    style,
    drawnStyle,
    cells,
    busy,
    error,
    quota,
    cost,
    canDraw,
    selected,
    cellUrl,
    onStyle,
    onDraw,
    onClose,
    onSelect,
    onPick,
  }: Props = $props();

  /** 만들기 탭과 같은 갈래 심볼이다. */
  const styles: { value: AiStyle; label: MessageKey; glyph: GlyphName }[] = [
    { value: "glyph", label: "ai.glyphShort", glyph: "look-fill" },
    { value: "color", label: "ai.colorShort", glyph: "look-color" },
  ];
  const done = $derived(cells.filter((cell) => cell.state === "ready").length);
  const planning = $derived(cells.length > 0 && cells.every((cell) => cell.state === "waiting"));
  const again = $derived(
    style === drawnStyle && cells.length > 0
      ? t("aiSketch.again", { cost })
      : t(style === "glyph" ? "aiSketch.asGlyph" : "aiSketch.asColor", { cost }),
  );
  /** 머리줄 숫자: 그리는 중이면 다 된 칸 수, 아니면 오늘 남은 장수. */
  const count = $derived(
    busy
      ? {
          text: `${done}/${cells.length}`,
          title: planning
            ? t("aiSketch.planning")
            : t("aiSketch.drawing", { done, count: cells.length }),
        }
      : quota
        ? {
            text: `${quota.left}/${quota.limit}`,
            title: t("ai.quota", { left: quota.left, limit: quota.limit }),
          }
        : null,
  );
  const cell =
    "flex w-9 shrink-0 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-ai-hover focus-visible:outline-2 focus-visible:outline-accent";
</script>

<section aria-label={t("aiSketch.label")} class={["border-b border-line-structure"]}>
  <div class={["flex h-9 items-stretch border-b border-line-division"]}>
    <h2 class={["flex min-w-0 flex-1 items-center gap-1.5 ps-3 text-xs font-semibold"]}>
      <span class={["text-ai"]}><Glyph name="spark" size="size-4" /></span>
      <span class={["truncate"]}>{query}</span>
    </h2>
    {#if count}
      <span
        title={count.title}
        class={[
          "flex shrink-0 items-center px-2 text-xs tabular-nums",
          !busy && !canDraw ? "text-error-700-300" : "text-surface-700-300",
        ]}
      >
        <span class={["sr-only"]}>{count.title}</span>
        <span aria-hidden="true">{count.text}</span>
      </span>
    {/if}
    <div role="radiogroup" aria-label={t("ai.styleLabel")} class={["flex"]}>
      {#each styles as option (option.value)}
        <label
          title={t(option.label)}
          class={[
            "relative flex w-9 items-center justify-center border-s border-line-division -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent has-checked:has-focus-visible:outline-on-tone",
            style === option.value
              ? "bg-ai-mid text-on-tone"
              : "text-surface-600-400 hover:bg-ai-hover",
          ]}
        >
          <input
            type="radio"
            name="ai-sketch-style"
            aria-label={t(option.label)}
            class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
            value={option.value}
            checked={style === option.value}
            onchange={() => onStyle(option.value)}
          />
          <Glyph name={option.glyph} size="size-4" />
        </label>
      {/each}
    </div>
    <button
      type="button"
      aria-label={busy && count ? count.title : again}
      title={busy && count ? count.title : again}
      class={[cell, "disabled:text-surface-500 disabled:hover:bg-transparent"]}
      disabled={busy || !canDraw}
      onclick={onDraw}
    >
      {#if busy}
        <Glyph name="spinner" size="size-4" spin />
      {:else}
        <Glyph name="redraw" size="size-4" />
      {/if}
    </button>
    <button
      type="button"
      aria-label={t("aiSketch.close")}
      title={t("aiSketch.close")}
      class={[cell]}
      onclick={onClose}
    >
      <Glyph name="close" size="size-4" />
    </button>
  </div>

  {#if cells.length > 0}
    <AiCells
      {cells}
      label={(index) => t("aiSketch.cell", { query, n: index + 1 })}
      {selected}
      columns={4}
      {cellUrl}
      fixedColor={drawnStyle === "color"}
      {onSelect}
      {onPick}
    />
  {/if}

  <p role="status" class={["sr-only"]}>{busy && count ? count.title : ""}</p>
  {#if error}
    <p role="alert" class={["px-3 py-2 text-xs text-error-700-300"]}>{error}</p>
  {/if}
</section>
