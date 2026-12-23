<!-- @component 국기 탭: 나라 이름 검색, 대륙과 국기 모양 고르기, 묶음별 국기 격자, 넣기 판(미리보기, 테두리, 크기). 격자는 고른 모양 그대로 보인다. 한 번 누르면 고르고, 두 번 누르거나 Enter면 바로 넣고, Shift·Ctrl(⌘)을 누른 채 누르면 여러 개를 고른다. 화살표로 칸을 옮긴다. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import {
    flagName,
    flagRegions,
    flagUrl,
    type FlagLook,
    type FlagRegion,
    type FlagShape,
  } from "#lib/entities/flag/index.js";
  import { formatNumber, t } from "#lib/shared/i18n/index.js";
  import Choices from "./Choices.view.svelte";
  import Glyph from "./Glyph.view.svelte";
  import SizeSteps from "./SizeSteps.view.svelte";
  import { flagShapes } from "./flag-picker.svelte.js";
  import { cell, focus, idle, primary } from "./pane-classes.js";

  type Group = { key: FlagRegion | "popular" | "found"; codes: string[] };
  type Props = {
    groups: Group[];
    nameOf: (code: string) => string;
    query: string;
    region: FlagRegion | null;
    look: FlagLook;
    /** 고른 국기들. 마지막 것이 미리보기에 보인다. */
    picked: string[];
    preview: string | null;
    canInsert: boolean;
    /** PowerPoint 밖이면 넣기 자리에 그림 복사가 선다. */
    outside: boolean;
    busy: boolean;
    error: string | null;
    copied: boolean;
    onQuery: (query: string) => void;
    onRegion: (region: FlagRegion | null) => void;
    onLook: (change: Partial<FlagLook>) => void;
    onChoose: (code: string, more: boolean) => void;
    onPick: (code: string) => void;
    onClear: () => void;
    onInsert: () => void;
    onCopy: () => void;
    onCopyImage: () => void;
    slideBar?: Snippet;
  };
  let {
    groups,
    nameOf,
    query,
    region,
    look,
    picked,
    preview,
    canInsert,
    outside,
    busy,
    error,
    copied,
    onQuery,
    onRegion,
    onLook,
    onChoose,
    onPick,
    onClear,
    onInsert,
    onCopy,
    onCopyImage,
    slideBar,
  }: Props = $props();

  /** 모양 고르기의 도형과, 격자에서 그 모양으로 자르는 틀. */
  const faces: Record<FlagShape, { mark: string; thumb: string }> = {
    circle: { mark: "size-4 rounded-full", thumb: "size-11 rounded-full" },
    rounded: { mark: "h-3 w-4 rounded-[3px]", thumb: "h-9 w-12 rounded-[5px]" },
    rect: { mark: "h-3 w-4", thumb: "h-9 w-12" },
    square: { mark: "size-3.5", thumb: "size-10" },
  };

  const selected = $derived(picked.at(-1) ?? null);
  const many = $derived(picked.length > 1);
  const total = $derived(groups.reduce((sum, group) => sum + group.codes.length, 0));
  const titleOf = ({ key, codes }: Group) =>
    key === "popular"
      ? t("flag.popular")
      : key === "found"
        ? t("count", { count: formatNumber(codes.length) })
        : t(`flag.region.${key}`);

  let root = $state<HTMLDivElement>();
  let searchInput = $state<HTMLInputElement>();
  let main = $state<HTMLElement>();
  /** Tab이 서는 칸 하나. 화살표로 옮긴 칸을 따라간다. 같은 국기가 두 묶음에 있을 수 있어 묶음까지 적는다. */
  let cursor = $state<string | null>(null);
  const idOf = (group: Group, code: string) => `${group.key}/${code}`;
  const first = $derived(groups.flatMap((group) => group.codes.map((code) => idOf(group, code))));
  const active = $derived(cursor && first.includes(cursor) ? cursor : (first[0] ?? null));

  /** 화살표가 가리키는 칸. 위아래는 줄마다 칸 수가 달라, 다음 줄에서 가로로 가장 가까운 칸을 찾는다. */
  function neighbor(cells: HTMLElement[], at: number, key: string): HTMLElement | undefined {
    if (key === "ArrowRight") return cells[at + 1];
    if (key === "ArrowLeft") return cells[at - 1];
    if (key === "Home") return cells[0];
    if (key === "End") return cells.at(-1);
    if (key !== "ArrowDown" && key !== "ArrowUp") return undefined;
    const from = cells[at].getBoundingClientRect();
    const down = key === "ArrowDown";
    const boxes = cells.map((element) => ({ element, box: element.getBoundingClientRect() }));
    const beyond = boxes.filter(({ box }) =>
      down ? box.top >= from.bottom - 1 : box.bottom <= from.top + 1,
    );
    const line = down
      ? Math.min(...beyond.map(({ box }) => box.top))
      : Math.max(...beyond.map(({ box }) => box.top));
    return beyond
      .filter(({ box }) => Math.abs(box.top - line) < 2)
      .sort((a, b) => Math.abs(a.box.left - from.left) - Math.abs(b.box.left - from.left))[0]
      ?.element;
  }

  function onCellKey(event: KeyboardEvent, code: string): void {
    if (event.key === "Enter") {
      event.preventDefault();
      onPick(code);
      return;
    }
    if (event.key === " " && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onChoose(code, true);
      return;
    }
    const cells = [...(main?.querySelectorAll<HTMLElement>("button[data-cell]") ?? [])];
    const next = neighbor(cells, cells.indexOf(event.currentTarget as HTMLElement), event.key);
    if (!next) return;
    event.preventDefault();
    cursor = next.dataset.cell ?? null;
    next.focus();
  }

  function onWindowKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || !root?.checkVisibility()) return;
    if (document.querySelector("dialog[open]")) return;
    const { target } = event;
    if (target instanceof HTMLInputElement && target.type === "search") return;
    const command = event.ctrlKey || event.metaKey;
    if (event.key === "/" && !command && !event.altKey) {
      event.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    } else if (event.key === "Escape" && picked.length > 0) {
      event.preventDefault();
      onClear();
    } else if (
      command &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === "c" &&
      selected &&
      !window.getSelection()?.toString()
    ) {
      event.preventDefault();
      onCopy();
    }
  }

  // 대륙이나 검색어를 바꾸면 처음부터 보인다.
  $effect(() => {
    void region;
    void query;
    main?.scrollTo({ top: 0 });
  });

  const insertLabel = $derived(
    many ? t("insert.many", { count: picked.length }) : t("insert.button"),
  );
</script>

<svelte:window onkeydown={onWindowKey} />

<div
  bind:this={root}
  class={["@container/pane flex h-full flex-col bg-surface-50-950 text-surface-950-50"]}
>
  <header class={["border-b border-line-structure"]}>
    <label class={["flex h-11 ps-(--tabs-w,0px) pe-(--handle-w,0px)"]}>
      <span class={["sr-only"]}>{t("flag.search")}</span>
      <input
        bind:this={searchInput}
        type="search"
        dir="auto"
        aria-keyshortcuts="/"
        class={[
          "w-full border-0 bg-transparent px-3 text-base text-ellipsis placeholder:text-surface-600-400",
          focus,
        ]}
        placeholder={t("flag.search")}
        value={query}
        oninput={(event) => onQuery(event.currentTarget.value)}
      />
    </label>
    <div class={["flex h-9 items-stretch border-t border-line-division"]}>
      <select
        aria-label={t("flag.region")}
        title={t("flag.region")}
        class={["min-w-0 flex-1 cursor-pointer items-center bg-transparent pick text-xs", focus]}
        value={region ?? ""}
        onchange={(event) =>
          onRegion(flagRegions.find((area) => area === event.currentTarget.value) ?? null)}
      >
        <option value="">{t("flag.all")}</option>
        {#each flagRegions as area (area)}
          <option value={area}>{t(`flag.region.${area}`)}</option>
        {/each}
      </select>
      <Choices
        label={t("flag.shape")}
        name="flag-shape"
        items={flagShapes.map((value) => ({ value, label: t(`flag.shape.${value}`) }))}
        value={look.shape}
        onChoose={(shape) => onLook({ shape })}
        class="flex shrink-0"
        cell="w-9 flex-none border-s border-line-division text-surface-600-400 @max-[19.5rem]/pane:w-8"
      >
        {#snippet face(item)}
          <span aria-hidden="true" class={["bg-current", faces[item.value].mark]}></span>
        {/snippet}
      </Choices>
    </div>
  </header>

  <div class={["flex min-h-0 flex-1 flex-col @3xl/pane:flex-row"]}>
    <main
      bind:this={main}
      class={["min-h-[min(9rem,40%)] min-w-0 flex-1 overflow-y-auto [scrollbar-width:none]"]}
    >
      {#if total === 0}
        <p
          class={[
            "flex flex-col items-center gap-2 px-3 py-10 text-center text-sm text-surface-700-300",
          ]}
        >
          <Glyph name="search" />{t("flag.empty")}
        </p>
      {:else}
        {#each groups as group (group.key)}
          <section aria-label={titleOf(group)}>
            <h2
              class={[
                "sticky top-0 z-10 flex h-7 items-center justify-between border-b border-line-hair bg-surface-50-950 px-3 text-xs font-semibold",
              ]}
            >
              {titleOf(group)}
              {#if group.key !== "popular" && group.key !== "found"}
                <span class={["font-normal text-surface-700-300 tabular-nums"]}>
                  {group.codes.length}
                </span>
              {/if}
            </h2>
            <ul class={["grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] p-1.5"]}>
              {#each group.codes as code (code)}
                {const id = $derived(idOf(group, code))}
                {const on = $derived(picked.includes(code))}
                {const name = $derived(nameOf(code))}
                <li class={["min-w-0"]}>
                  <button
                    type="button"
                    data-cell={id}
                    title={name}
                    tabindex={id === active ? 0 : -1}
                    aria-pressed={on}
                    class={[
                      "flex h-19 w-full flex-col items-center justify-end gap-1.5 px-1 pb-1.5 select-none",
                      focus,
                      on
                        ? "bg-accent-low text-accent shadow-[inset_0_0_0_2px] shadow-accent"
                        : "hover:bg-accent-hover",
                    ]}
                    onclick={(event) => {
                      cursor = id;
                      onChoose(code, event.ctrlKey || event.metaKey || event.shiftKey);
                    }}
                    ondblclick={(event) => {
                      if (!event.shiftKey && !event.ctrlKey && !event.metaKey) onPick(code);
                    }}
                    onkeydown={(event) => onCellKey(event, code)}
                  >
                    <span class={["flex min-h-0 flex-1 items-center"]}>
                      <span class={["relative block overflow-hidden", faces[look.shape].thumb]}>
                        <img
                          src={flagUrl(code, look.shape)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          draggable="false"
                          class={["size-full object-cover"]}
                        />
                        <!-- 흰 국기의 가장자리가 보이게 겹치는 선. -->
                        <span
                          class={[
                            "absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px] shadow-black/15 dark:shadow-white/20",
                          ]}
                        ></span>
                      </span>
                    </span>
                    <span class={["w-full truncate text-center text-xs leading-4"]}>{name}</span>
                  </button>
                </li>
              {/each}
            </ul>
          </section>
        {/each}
      {/if}
    </main>

    <section
      aria-label={t("insert.label")}
      class={[
        "border-t border-line-structure @3xl/pane:w-80 @3xl/pane:shrink-0 @3xl/pane:border-s @3xl/pane:border-t-0",
      ]}
    >
      {@render slideBar?.()}
      <div class={["grid grid-cols-4 gap-px bg-line-division"]}>
        <div
          class={[
            "col-span-4 flex h-16 items-stretch divide-x divide-line-division bg-surface-50-950",
          ]}
        >
          <div class={["flex w-20 shrink-0 items-center justify-center bg-surface-50 keyline"]}>
            {#if preview && selected}
              <img
                src={preview}
                alt={t("insert.preview", { name: nameOf(selected) })}
                class={["max-h-11 max-w-14"]}
              />
            {/if}
          </div>
          <p class={["flex min-w-0 flex-1 items-center gap-1.5 ps-3 text-sm font-semibold"]}>
            {#if many}
              <span
                class={[
                  "shrink-0 bg-surface-950-50 px-1.5 text-xs leading-5 text-surface-50-950 tabular-nums",
                ]}
              >
                {picked.length}
              </span>
            {/if}
            {#if selected}
              {const name = $derived(nameOf(selected))}
              {const english = $derived(flagName(selected, "en"))}
              <span class={["flex min-w-0 flex-col"]} title={name}>
                <span class={["truncate leading-tight"]}>{name}</span>
                {#if english !== name}
                  <span class={["truncate text-xs leading-tight font-normal text-surface-700-300"]}>
                    {english}
                  </span>
                {/if}
              </span>
            {/if}
          </p>
          <button
            type="button"
            aria-label={t("flag.outline")}
            title={t("flag.outline")}
            aria-pressed={look.outline}
            class={["w-11 shrink-0", cell, look.outline && "bg-accent-low text-accent"]}
            onclick={() => onLook({ outline: !look.outline })}
          >
            <Glyph name="ring" />
          </button>
        </div>
        <div class={["col-span-4 grid"]}>
          <SizeSteps name="flag-size" size={look.size} onSize={(size) => onLook({ size })} />
        </div>
        <button
          type="button"
          aria-label={outside ? t("insert.imageHint") : insertLabel}
          title={outside ? t("insert.imageHint") : canInsert ? insertLabel : t("insert.outside")}
          class={["col-span-3 h-11", primary]}
          disabled={!selected || !(canInsert || outside) || busy}
          onclick={outside ? onCopyImage : onInsert}
        >
          <Glyph name={outside ? (copied ? "check" : "copy") : "insert"} />
          <span aria-hidden="true" class={["truncate tabular-nums"]}>
            {outside ? t("insert.image") : `${t("insert.label")}${many ? ` ${picked.length}` : ""}`}
          </span>
        </button>
        <button
          type="button"
          aria-label={t("insert.copy")}
          title={t("insert.copy")}
          class={["w-full bg-surface-50-950", cell, idle]}
          disabled={!selected}
          onclick={onCopy}
        >
          <Glyph name={outside ? "code" : copied ? "check" : "copy"} />
        </button>
      </div>
      <p role="status" class={["sr-only"]}>{copied ? t("insert.copied") : ""}</p>
      {#if error}
        <p
          role="alert"
          class={["border-t border-line-division px-3 py-1.5 text-xs text-error-700-300"]}
        >
          {error}
        </p>
      {/if}
    </section>
  </div>
</div>
