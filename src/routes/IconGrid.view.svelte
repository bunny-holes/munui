<!-- @component 검색 결과 아이콘 격자. 칸은 선으로 나누고 고른 칸은 먹으로 채운다. 한 번 누르면 고르고, 두 번 누르면 바로 넣는다. 키보드로는 Tab 한 번에 격자로 들어와 화살표로 옮긴다. 칸이 크면 이름도 보인다. 더 있으면 끝에 닿기 전에 다음 묶음을 저절로 받는다(무한 스크롤). -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { IconEntry } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";

  type Props = {
    icons: IconEntry[];
    total: number;
    selected: string | null;
    columns: 2 | 3 | 4;
    previewUrl: (name: string) => string;
    onSelect: (name: string) => void;
    /** 두 번 누른 아이콘. 고르기를 거치지 않고 바로 넣는다. */
    onPick: (name: string) => void;
    onMore: () => void;
    /**
     * 그림이 제 색을 지닌 세트(컬러 로고, 이모지, 국기)면 true. 색을 뒤집으면 그림이 망가지므로 고른 칸을 먹으로 채우지
     * 않고 테두리로 표시하고, 어두운 화면에서는 그림 뒤에 흰 바탕을 깐다.
     */
    fixedColor?: boolean | ((name: string) => boolean);
    /** 칸에 보이는 이름. 전체 세트에서는 `세트/아이콘` 대신 "아이콘 · 세트"를 보인다. */
    label?: (name: string) => string;
    /** 격자 맨 앞에 서는 칸(찾기의 "AI로 그리기"). 화살표 옮기기에는 들지 않는다. */
    lead?: Snippet;
  };

  let {
    icons,
    total,
    selected,
    columns,
    previewUrl,
    onSelect,
    onPick,
    onMore,
    fixedColor = false,
    label = (name) => name,
    lead,
  }: Props = $props();

  const colorFixed = (name: string) =>
    typeof fixedColor === "function" ? fixedColor(name) : fixedColor;

  const grids = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" };

  /**
   * 무한 스크롤: 격자 끝의 표지가 스크롤 영역 아래 300px 안에 들어오면 다음 묶음을 부른다. 묶음이 늘 때마다 다시
   * 지켜봐, 받은 뒤에도 표지가 보이면(화면이 커서 한 묶음으로 다 차지 않으면) 이어서 받는다.
   */
  let sentinel = $state<HTMLElement>();
  $effect(() => {
    void icons.length;
    const target = sentinel;
    if (!target) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onMore();
      },
      { root: target.closest("main"), rootMargin: "0px 0px 300px 0px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  });

  /**
   * Tab이 서는 칸 하나(roving tabindex). 아이콘마다 Tab이 서면 결과를 다 지나야 넣기 판에 닿는다. 처음에는 고른 칸,
   * 없으면 첫 칸이고, 화살표로 옮긴 칸을 따라간다.
   */
  let cursor = $state<number | null>(null);
  let list = $state<HTMLUListElement>();
  const active = $derived(
    Math.min(
      cursor ??
        Math.max(
          0,
          icons.findIndex((icon) => icon.name === selected),
        ),
      icons.length - 1,
    ),
  );

  const moves: Record<string, (at: number) => number> = {
    ArrowRight: (at) => at + 1,
    ArrowLeft: (at) => at - 1,
    ArrowDown: (at) => at + columns,
    ArrowUp: (at) => at - columns,
    Home: () => 0,
    End: () => icons.length - 1,
  };

  function onKeydown(event: KeyboardEvent) {
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const next = Math.min(Math.max(move(active), 0), icons.length - 1);
    cursor = next;
    list?.querySelectorAll<HTMLButtonElement>("button[data-cell]")[next]?.focus();
  }
  const named = $derived(columns <= 3);
</script>

<section aria-label={t("grid.label")} class={["overflow-x-clip"]}>
  {#if total === 0}
    <p class={["px-3 py-10 text-center text-sm text-surface-700-300"]}>{t("grid.empty")}</p>
  {:else}
    <ul bind:this={list} class={["-me-px grid", grids[columns]]}>
      {#if lead}
        <li class={["min-w-0 border-r border-b border-surface-200-800"]}>{@render lead()}</li>
      {/if}
      {#each icons as icon, index (icon.name)}
        <li class={["min-w-0 border-r border-b border-surface-200-800"]}>
          <button
            type="button"
            data-cell
            title={label(icon.name)}
            tabindex={index === active ? 0 : -1}
            onkeydown={onKeydown}
            aria-pressed={icon.name === selected}
            class={[
              "flex aspect-square w-full flex-col select-none -outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500",
              icon.name === selected
                ? colorFixed(icon.name)
                  ? "bg-surface-100-900 outline-2 outline-surface-950-50"
                  : "bg-surface-950-50 text-surface-50-950"
                : "hover:bg-surface-100-900",
            ]}
            onclick={() => {
              cursor = index;
              onSelect(icon.name);
            }}
            ondblclick={() => onPick(icon.name)}
          >
            <span class={["flex min-h-0 flex-1 items-center justify-center"]}>
              <img
                src={previewUrl(icon.name)}
                alt={named ? "" : label(icon.name)}
                loading="lazy"
                class={[
                  "aspect-square w-[44%]",
                  colorFixed(icon.name)
                    ? "dark:rounded-sm dark:bg-white dark:p-[4%]"
                    : icon.name === selected
                      ? "invert dark:invert-0"
                      : "dark:invert",
                ]}
              />
            </span>
            {#if named}
              <span class={["w-full truncate px-2 pb-2 text-center text-xs"]}
                >{label(icon.name)}</span
              >
            {/if}
          </button>
        </li>
      {/each}
    </ul>
    {#if icons.length < total}
      <div bind:this={sentinel} aria-hidden="true" class={["h-px"]}></div>
    {/if}
  {/if}
</section>
