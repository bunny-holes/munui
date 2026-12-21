<!-- @component 찾기 탭의 AI 안 판: 검색어 하나로 그린 안 4개. 칸은 끝나는 대로 하나씩 보이고, 고르면 아래 넣기 판이 다른 아이콘처럼 색·배경을 입혀 넣거나 복사한다. 단색이 기본이고 컬러로 바꿔 다시 그릴 수 있다. -->
<script lang="ts">
  import type { AiQuota, AiStyle } from "#lib/entities/ai-set/index.js";
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import AiCells from "./AiCells.view.svelte";
  import type { AiCell } from "./ai-maker.svelte.js";
  import Glyph from "./Glyph.view.svelte";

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

  const styles: { value: AiStyle; label: MessageKey }[] = [
    { value: "glyph", label: "ai.glyphShort" },
    { value: "color", label: "ai.colorShort" },
  ];
  const quoted = $derived(t("elsewhere.quote", { text: query }));
  const done = $derived(cells.filter((cell) => cell.state === "ready").length);
  const planning = $derived(cells.length > 0 && cells.every((cell) => cell.state === "waiting"));
  const again = $derived(
    style === drawnStyle && cells.length > 0
      ? t("aiSketch.again", { cost })
      : t(style === "glyph" ? "aiSketch.asGlyph" : "aiSketch.asColor", { cost }),
  );
</script>

<section aria-label={t("aiSketch.label")} class={["border-b border-surface-950-50"]}>
  <div class={["flex h-9 items-stretch border-b border-surface-200-800"]}>
    <h2 class={["flex min-w-0 flex-1 items-center gap-1.5 px-3 text-xs font-semibold"]}>
      <Glyph name="spark" />
      <span class={["truncate"]}>{t("aiSketch.title", { query: quoted })}</span>
    </h2>
    <div role="radiogroup" aria-label={t("ai.styleLabel")} class={["flex"]}>
      {#each styles as option (option.value)}
        <label
          class={[
            "relative flex items-center border-s border-surface-200-800 px-2.5 text-xs -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-surface-500",
            style === option.value
              ? "bg-surface-950-50 text-surface-50-950"
              : "text-surface-700-300 hover:bg-surface-100-900",
          ]}
        >
          <input
            type="radio"
            name="ai-sketch-style"
            class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
            value={option.value}
            checked={style === option.value}
            onchange={() => onStyle(option.value)}
          />
          {t(option.label)}
        </label>
      {/each}
    </div>
    <button
      type="button"
      aria-label={t("aiSketch.close")}
      title={t("aiSketch.close")}
      class={[
        "flex w-9 shrink-0 items-center justify-center border-s border-surface-200-800 -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
      ]}
      onclick={onClose}
    >
      <Glyph name="close" />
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

  {#if error}
    <p role="alert" class={["px-3 py-2 text-xs text-error-700-300"]}>{error}</p>
  {/if}
  <div class={["flex min-h-9 items-stretch"]}>
    <p
      role="status"
      class={["flex min-w-0 flex-1 items-center px-3 py-1.5 text-xs text-surface-700-300"]}
    >
      {#if planning}
        {t("aiSketch.planning")}
      {:else if busy}
        {t("aiSketch.drawing", { done, count: cells.length })}
      {:else if done > 0}
        {t("aiSketch.hint")}
      {:else if quota}
        {t("aiSketch.left", { left: quota.left, limit: quota.limit })}
      {/if}
    </p>
    {#if !busy}
      <button
        type="button"
        class={[
          "shrink-0 border-s border-surface-200-800 px-3 text-xs font-semibold -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:font-normal disabled:text-surface-500 disabled:hover:bg-transparent",
        ]}
        disabled={!canDraw}
        onclick={onDraw}
      >
        {again}
      </button>
    {/if}
  </div>
</section>
