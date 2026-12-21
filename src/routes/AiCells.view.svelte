<!-- @component AI가 그리는 칸들. 칸은 끝나는 대로 하나씩 그림이 되고, 그 전에는 칸마다 진행 표시(준비 중, 그리는 중)를 둔다. 실패한 칸은 그렇다고 보인다. 한 번 누르면 고르고, 두 번 누르면 바로 넣는다. 만들기 탭의 세트와 찾기 탭의 AI 안이 같이 쓴다. -->
<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import type { AiCell } from "./ai-maker.svelte.js";

  type Props = {
    cells: AiCell[];
    /** 칸 이름. 단추의 이름과, 칸이 크면 그림 아래 글로 쓴다. */
    label: (index: number) => string;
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
    selected,
    columns,
    cellUrl,
    fixedColor,
    onSelect,
    onPick,
    selectFailed = false,
  }: Props = $props();

  const grids = { 2: "grid-cols-2", 4: "grid-cols-4" };
  const named = $derived(columns === 2);
  const stateNote = (cell: AiCell) =>
    cell.state === "waiting"
      ? t("aiCell.waiting")
      : cell.state === "drawing"
        ? t("aiCell.drawing")
        : cell.state === "failed"
          ? t("aiCell.failed")
          : "";
</script>

<ul class={["-me-px grid", grids[columns]]}>
  {#each cells as cell, index (index)}
    {@const usable = cell.state === "ready" || (selectFailed && cell.state === "failed")}
    <li class={["min-w-0 border-r border-b border-surface-200-800"]}>
      <button
        type="button"
        title={cell.state === "ready" ? label(index) : `${label(index)} · ${stateNote(cell)}`}
        aria-label={cell.state === "ready" ? label(index) : `${label(index)} · ${stateNote(cell)}`}
        aria-pressed={index === selected}
        aria-busy={cell.state === "waiting" || cell.state === "drawing"}
        aria-disabled={!usable}
        class={[
          "relative flex aspect-square w-full flex-col select-none -outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500",
          index === selected
            ? fixedColor || cell.state !== "ready"
              ? "bg-surface-100-900 outline-2 outline-surface-950-50"
              : "bg-surface-950-50 text-surface-50-950"
            : usable
              ? "hover:bg-surface-100-900"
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
            <span aria-hidden="true" class={["text-lg font-semibold text-error-700-300"]}>!</span>
          {:else}
            <!-- 진행 표시: 준비 중은 점선 칸, 그리는 중은 깜박이는 칸. 움직임을 줄인 환경에서는 깜박이지 않는다. -->
            <span
              aria-hidden="true"
              class={[
                "aspect-square w-[44%]",
                cell.state === "drawing"
                  ? "bg-surface-200-800 motion-safe:animate-pulse"
                  : "border border-dashed border-surface-400-600",
              ]}
            ></span>
          {/if}
        </span>
        <span
          class={[
            "w-full truncate px-1.5 pb-1.5 text-center text-[11px] leading-tight",
            cell.state === "ready" ? "" : "text-surface-700-300",
            !named && cell.state === "ready" && "sr-only",
          ]}
          >{cell.state === "ready"
            ? label(index)
            : named
              ? `${label(index)} · ${stateNote(cell)}`
              : stateNote(cell)}</span
        >
      </button>
    </li>
  {/each}
</ul>
