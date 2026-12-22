<!-- @component 검색 결과 아이콘 격자. 칸은 선으로 나누고 고른 칸은 먹으로 채운다. 한 번 누르면 고르고, 두 번 누르거나 Enter면 바로 넣는다. Shift·Ctrl(⌘)을 누른 채 누르면 여러 개를 고른다. 키보드로는 Tab 한 번에 격자로 들어와 화살표로 옮기고, Shift+화살표로 이어 고르고 Ctrl+Space로 하나씩 더한다. 즐겨찾기 칸은 귀퉁이에 작은 별이 선다. 칸이 크면 이름도 보인다. 더 있으면 끝에 닿기 전에 다음 묶음을 저절로 받는다(무한 스크롤). -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import type { IconEntry } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph from "./Glyph.view.svelte";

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
    /** 여러 개 고른 칸들. 둘 이상일 때만 찬다. */
    marked?: string[];
    /**
     * 여러 개 고르기. 고른 칸 전부와 미리보기에 보일 칸이다. 다 풀었으면 빈 목록과 null이다. 없으면 Shift·Ctrl 누르기도
     * 한 개 고르기다.
     */
    onMark?: (names: string[], primary: string | null) => void;
    /** 즐겨찾기에 든 칸이면 true. 귀퉁이에 작은 별을 둔다. */
    starred?: (name: string) => boolean;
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
    marked = [],
    onMark,
    starred = () => false,
  }: Props = $props();

  const colorFixed = (name: string) =>
    typeof fixedColor === "function" ? fixedColor(name) : fixedColor;

  /**
   * 한 줄의 칸 수. 고른 칸 수는 좁은 작업창(440px까지)의 것이고, 작업창을 더 넓히면 칸이 커지는 대신 칸 수가 는다.
   * 그래야 넓게 벌려도 아이콘이 한 화면에 많이 보인다.
   */
  let width = $state(0);
  const across = $derived(Math.max(columns, Math.floor((width * columns) / 440)));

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
    ArrowDown: (at) => at + across,
    ArrowUp: (at) => at - across,
    Home: () => 0,
    End: () => icons.length - 1,
  };

  /** Shift로 이어 고를 때의 시작 칸. 그냥 누른 칸이고, 없으면 지금 고른 칸이다. */
  let anchor = $state<number | null>(null);
  // 바깥에서 고르기가 바뀌면(Esc, 기록에서 다시 고르기) 시작 칸을 고른 칸으로 되돌린다. 여러 개 고르는 중에는 둔다.
  $effect(() => {
    void selected;
    if (marked.length === 0) anchor = null;
  });
  const pressed = (name: string) => name === selected || marked.includes(name);

  /** Shift면 시작 칸부터 이어서, Ctrl·⌘면 하나씩 더하거나 빼고, 아니면 하나만 고른다. */
  function choose(index: number, modifiers: { range: boolean; toggle: boolean }): void {
    const name = icons[index].name;
    cursor = index;
    const from = anchor ?? icons.findIndex((icon) => icon.name === selected);
    if (onMark && modifiers.range && from >= 0) {
      const [low, high] = from < index ? [from, index] : [index, from];
      onMark(
        icons.slice(low, high + 1).map((icon) => icon.name),
        name,
      );
      return;
    }
    if (onMark && modifiers.toggle) {
      const base = marked.length > 0 ? [...marked] : selected ? [selected] : [];
      const next = base.includes(name) ? base.filter((item) => item !== name) : [...base, name];
      anchor = index;
      onMark(next, next.includes(name) ? name : (next.at(-1) ?? null));
      return;
    }
    anchor = index;
    onSelect(name);
  }

  function focusCell(index: number): void {
    list?.querySelectorAll<HTMLButtonElement>("button[data-cell]")[index]?.focus();
  }

  /** 칸에서 누른 키. `at`은 포커스가 선 칸이다. */
  function onKeydown(event: KeyboardEvent, at: number) {
    if (event.key === "Enter") {
      // Enter는 고르기를 건너뛰고 바로 넣는다. 고르기만 하려면 Space다.
      event.preventDefault();
      onPick(icons[at].name);
      return;
    }
    if (event.key === " " && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      choose(at, { range: false, toggle: true });
      return;
    }
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const next = Math.min(Math.max(move(at), 0), icons.length - 1);
    if (event.shiftKey && onMark) {
      if (anchor === null) anchor = at;
      choose(next, { range: true, toggle: false });
    }
    cursor = next;
    focusCell(next);
  }
  const named = $derived(columns <= 3);
</script>

<section bind:clientWidth={width} aria-label={t("grid.label")} class={["overflow-x-clip"]}>
  {#if total === 0}
    <p
      class={[
        "flex flex-col items-center gap-2 px-3 py-10 text-center text-sm text-surface-700-300",
      ]}
    >
      <Glyph name="search" />{t("grid.empty")}
    </p>
  {:else}
    <ul
      bind:this={list}
      class={["-me-px grid"]}
      style:grid-template-columns={`repeat(${across}, minmax(0, 1fr))`}
    >
      {#if lead}
        <li class={["min-w-0 border-r border-b border-line-hair"]}>{@render lead()}</li>
      {/if}
      {#each icons as icon, index (icon.name)}
        <li class={["min-w-0 border-r border-b border-line-hair"]}>
          <button
            type="button"
            data-cell
            title={label(icon.name)}
            tabindex={index === active ? 0 : -1}
            onkeydown={(event) => onKeydown(event, index)}
            aria-pressed={pressed(icon.name)}
            class={[
              "relative flex aspect-square w-full flex-col select-none -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent aria-pressed:focus-visible:outline-on-tone",
              pressed(icon.name)
                ? colorFixed(icon.name)
                  ? "bg-accent-low outline-2 outline-accent"
                  : "bg-accent text-on-tone"
                : "hover:bg-accent-hover",
            ]}
            onclick={(event) =>
              choose(index, {
                range: event.shiftKey,
                toggle: event.ctrlKey || event.metaKey,
              })}
            ondblclick={(event) => {
              if (!event.shiftKey && !event.ctrlKey && !event.metaKey) onPick(icon.name);
            }}
          >
            {#if starred(icon.name)}
              <span aria-hidden="true" class={["absolute end-1 top-1 opacity-70"]}>
                <Glyph name="starred" size="size-3" />
              </span>
            {/if}
            <span class={["flex min-h-0 flex-1 items-center justify-center"]}>
              <img
                src={previewUrl(icon.name)}
                alt={named ? "" : label(icon.name)}
                loading="lazy"
                class={[
                  "aspect-square w-[44%]",
                  colorFixed(icon.name)
                    ? "dark:rounded-sm dark:bg-white dark:p-[4%]"
                    : pressed(icon.name)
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
