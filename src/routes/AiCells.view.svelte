<!-- @component AI가 그리는 칸들. 칸은 끝나는 대로 하나씩 그림이 되고, 그 전에는 칸마다 진행 심볼(준비 중은 점선 칸, 그리는 중은 도는 고리)을 둔다. 실패한 칸은 경고 심볼이다. 상태 글은 툴팁과 화면 읽기에만 둔다. 한 번 누르면 고르고, 두 번 누르면 바로 넣는다. 만들기 탭의 세트와 찾기 탭의 AI 안이 같이 쓴다. -->
<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import type { AiCell } from "./ai-maker.svelte.js";
  import Glyph from "./Glyph.view.svelte";

  type Props = {
    cells: AiCell[];
    /** 칸 이름. 단추의 이름과 툴팁으로 쓴다. */
    label: (index: number) => string;
    /** 칸이 크면(2칸) 그림 아래 적는 이름. 아직 모르면 빈 글이다. 없으면 이름을 적지 않는다. */
    caption?: (index: number) => string;
    selected: number | null;
    columns: 2 | 4;
    /** 다 된 칸의 그림 주소. */
    cellUrl: (index: number) => string;
    /** 컬러 그림이면 true. 고른 칸을 뒤집지 않고 테두리로 표시한다. */
    fixedColor: boolean;
    onSelect: (index: number) => void;
    onPick: (index: number) => void;
    /** 실패한 칸도 고를 수 있으면 true(내 세트에서 그 칸을 다시 그린다). */
    selectFailed?: boolean;
  };

  let {
    cells,
    label,
    caption,
    selected,
    columns,
    cellUrl,
    fixedColor,
    onSelect,
    onPick,
    selectFailed = false,
  }: Props = $props();

  /** 작업창을 넓히면 칸이 커지는 대신 한 줄의 칸 수가 는다. 안 4개는 줄 너비만 묶는다. */
  const grids = {
    2: "grid-cols-2 @md/pane:grid-cols-4 @6xl/pane:grid-cols-8",
    4: "max-w-2xl grid-cols-4",
  };
  const stateNote = (cell: AiCell) =>
    cell.state === "waiting"
      ? t("aiCell.waiting")
      : cell.state === "drawing"
        ? t("aiCell.drawing")
        : cell.state === "failed"
          ? t("aiCell.failed")
          : "";
  const nameOf = (cell: AiCell, index: number) =>
    cell.state === "ready" ? label(index) : `${label(index)} · ${stateNote(cell)}`;
</script>

<ul class={["-me-px grid", grids[columns]]}>
  {#each cells as cell, index (index)}
    {const usable = $derived(cell.state === "ready" || (selectFailed && cell.state === "failed"))}
    <li class={["min-w-0 border-r border-b border-line-hair"]}>
      <button
        type="button"
        title={nameOf(cell, index)}
        aria-label={nameOf(cell, index)}
        aria-pressed={index === selected}
        aria-busy={cell.state === "waiting" || cell.state === "drawing"}
        aria-disabled={!usable}
        class={[
          "relative flex aspect-square w-full flex-col select-none -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent aria-pressed:focus-visible:outline-on-tone",
          index === selected
            ? fixedColor || cell.state !== "ready"
              ? "bg-ai-low outline-2 outline-ai"
              : "bg-ai text-on-tone"
            : usable
              ? "hover:bg-ai-hover"
              : "cursor-default",
        ]}
        onclick={() => usable && onSelect(index)}
        ondblclick={() => cell.state === "ready" && onPick(index)}
      >
        <span class={["flex min-h-0 flex-1 items-center justify-center"]}>
          {#if cell.state === "ready"}
            <img
              src={cellUrl(index)}
              alt=""
              class={[
                "aspect-square w-[60%]",
                fixedColor
                  ? "dark:rounded-sm dark:bg-white dark:p-[4%]"
                  : index === selected
                    ? "invert dark:invert-0"
                    : "dark:invert",
              ]}
            />
          {:else if cell.state === "failed"}
            <span class={["text-error-700-300"]}><Glyph name="alert" /></span>
          {:else if cell.state === "drawing"}
            <span class={["text-ai"]}><Glyph name="spinner" spin /></span>
          {:else}
            <!-- 준비 중: 아직 그리지 않은 점선 칸. -->
            <span aria-hidden="true" class={["size-5 border border-dashed border-surface-400-600"]}
            ></span>
          {/if}
        </span>
        {#if caption}
          <span
            aria-hidden="true"
            class={[
              "w-full truncate px-1.5 pb-1.5 text-center text-[11px] leading-tight",
              cell.state !== "ready" && "text-surface-700-300",
            ]}
          >
            {caption(index) || "\u00a0"}
          </span>
        {/if}
      </button>
    </li>
  {/each}
</ul>
