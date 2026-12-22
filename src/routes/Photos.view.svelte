<!-- @component 사진 탭: 검색, 갈래와 제공처 고르기, 사진 격자, 고른 사진의 미리보기와 작가·출처, 넣는 크기, 넣기와 복사. 한 번 누르면 고르고, 두 번 누르거나 Enter면 바로 넣는다. 열 화면 앞서 다음 쪽을 저절로 받는다. 출처는 제공처의 조건이라 늘 글로 보인다. -->
<script lang="ts">
  import {
    photoKey,
    photoKinds,
    photoQueryMax,
    photoScale,
    photoScales,
    photoSourceInfo,
    type Photo,
    type PhotoKind,
    type PhotoSource,
  } from "#lib/entities/photo/index.js";
  import type { ChoiceOption } from "#lib/entities/icon-set/index.js";
  import { t, tSplit } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";
  import { aheadScreens, ScrollAhead } from "./scroll-ahead.svelte.js";
  import StepSlider from "./StepSlider.view.svelte";

  type Props = {
    query: string;
    kind: PhotoKind;
    /** 고른 제공처. null이면 전체다. */
    source: PhotoSource | null;
    /** 고를 수 있는 제공처. */
    offered: PhotoSource[];
    /** 지금 결과를 준 제공처. */
    sources: PhotoSource[];
    /** 첫 답이 오기 전에는 null. */
    items: Photo[] | null;
    /** 첫 쪽부터 다시 받는 중. 뒤에 붙일 쪽을 받는 동안은 아니다. */
    busy: boolean;
    /** 찾지 못한 까닭. */
    failure: string | null;
    selected: Photo | null;
    /** 넣는 크기(슬라이드에 대한 %). */
    scale: number;
    canInsert: boolean;
    /** 큰 파일을 받거나 넣는 중. */
    working: boolean;
    /** 넣기나 복사가 실패한 까닭. */
    error: string | null;
    copied: boolean;
    onQuery: (query: string) => void;
    onKind: (kind: PhotoKind) => void;
    onSource: (source: PhotoSource | null) => void;
    onSelect: (key: string | null) => void;
    /** 두 번 누르거나 Enter를 누른 사진. */
    onPick: (photo: Photo) => void;
    onMore: () => void;
    onRetry: () => void;
    onScale: (scale: number) => void;
    onInsert: () => void;
    onCopy: () => void;
  };

  let {
    query,
    kind,
    source,
    offered,
    sources,
    items,
    busy,
    failure,
    selected,
    scale,
    canInsert,
    working,
    error,
    copied,
    onQuery,
    onKind,
    onSource,
    onSelect,
    onPick,
    onMore,
    onRetry,
    onScale,
    onInsert,
    onCopy,
  }: Props = $props();

  const kindGlyphs: Record<PhotoKind, GlyphName> = {
    photo: "photo",
    illustration: "drawing",
    texture: "texture",
  };

  /** 입력이 멈추면 한 번 찾는다. 찾을 때마다 제공처에 요청이 가서 아이콘보다 오래 기다린다. Enter는 바로 찾는다. */
  const searchDelay = 600;
  let pending: ReturnType<typeof setTimeout> | undefined;
  function typed(text: string, delay = searchDelay): void {
    clearTimeout(pending);
    pending = setTimeout(() => onQuery(text), delay);
  }
  $effect(() => () => clearTimeout(pending));

  let root = $state<HTMLDivElement>();
  let searchInput = $state<HTMLInputElement>();
  function onWindowKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || !root?.checkVisibility()) return;
    if (event.target instanceof HTMLInputElement && event.target.type === "search") return;
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    } else if (event.key === "Escape" && selected) {
      event.preventDefault();
      onSelect(null);
    }
  }

  /** Unsplash만 고르면 한 쪽이 서른 장이고 모두가 함께 쓰는 요청 수가 적어, 덜 앞서 받는다. */
  const ahead = new ScrollAhead(() => ({
    count: items?.length ?? 0,
    more: onMore,
    screens: source === "unsplash" ? 3 : aheadScreens,
  }));

  /** Tab이 서는 칸 하나: 고른 사진, 없으면 첫 사진. 화살표로 옮긴다. */
  let list = $state<HTMLUListElement>();
  let cursor = $state<string | null>(null);
  const active = $derived.by(() => {
    const keys = (items ?? []).map(photoKey);
    return (
      [cursor, selected && photoKey(selected)].find((key) => key && keys.includes(key)) ?? keys[0]
    );
  });
  const topOf = (cell: HTMLElement) => cell.getBoundingClientRect().top;
  function onCellKey(event: KeyboardEvent, at: number, photo: Photo): void {
    if (event.key === "Enter") {
      event.preventDefault();
      onSelect(photoKey(photo));
      onPick(photo);
      return;
    }
    const cells = [...(list?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const across = cells.filter((cell) => topOf(cell) === topOf(cells[0])).length;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = Math.min(Math.max(at + step, 0), cells.length - 1);
    cursor = items ? photoKey(items[next]) : null;
    cells[next].focus();
  }

  const scaleOption: ChoiceOption = $derived({
    kind: "choice",
    key: "photoScale",
    label: t("photo.scale"),
    default: photoScale,
    choices: photoScales.map((value) => ({ value, label: `${value}%` })),
  });

  /** 그림은 바탕이 투명하고 검은 것이 많아, 어두운 테마에서도 흰 바탕에 자르지 않고 보인다. */
  const drawn = $derived(kind === "illustration");

  const photoTopics = [
    "topic.meeting",
    "topic.teamwork",
    "topic.growth",
    "topic.office",
    "topic.city",
    "topic.technology",
    "topic.nature",
    "topic.health",
  ] as const;

  const credit = $derived(tSplit("photo.credit", "source"));
  const focus = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";
  const cell = ["flex items-center justify-center hover:bg-accent-hover", focus];
</script>

{#snippet choice(name: string, label: string, glyph: GlyphName, on: boolean, choose: () => void)}
  <label
    title={label}
    class={[
      "relative flex flex-1 items-center justify-center -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent",
      on ? "bg-surface-200-800 text-surface-950-50" : "text-surface-700-300 hover:bg-accent-hover",
    ]}
  >
    <input
      type="radio"
      {name}
      aria-label={label}
      class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
      checked={on}
      onchange={choose}
    />
    <Glyph name={glyph} />
  </label>
{/snippet}

<svelte:window onkeydown={onWindowKey} />

<div
  bind:this={root}
  class={["@container/pane flex h-full flex-col bg-surface-50-950 text-surface-950-50"]}
>
  <header class={["border-b border-line-structure"]}>
    <label class={["flex h-11"]}>
      <span class={["sr-only"]}>{t("photo.search")}</span>
      <input
        bind:this={searchInput}
        type="search"
        dir="auto"
        maxlength={photoQueryMax}
        aria-keyshortcuts="/"
        class={[
          "w-full border-0 bg-transparent px-3 text-base text-ellipsis placeholder:text-surface-600-400",
          focus,
        ]}
        placeholder={t("photo.search")}
        value={query}
        oninput={(event) => typed(event.currentTarget.value)}
        onkeydown={(event) => {
          if (event.key === "Enter") typed(event.currentTarget.value, 0);
        }}
      />
    </label>
    <div class={["flex h-9 items-stretch border-t border-line-division"]}>
      <div role="radiogroup" aria-label={t("photo.kind")} class={["flex flex-3"]}>
        {#each photoKinds as value (value)}
          {@render choice(
            "photo-kind",
            t(`photo.kind.${value}`),
            kindGlyphs[value],
            kind === value,
            () => onKind(value),
          )}
        {/each}
      </div>
      <select
        aria-label={t("photo.source")}
        title={t("photo.source")}
        class={[
          "min-w-0 flex-4 items-center pick cursor-pointer border-s border-line-division bg-surface-50-950 text-xs text-ellipsis",
          focus,
        ]}
        value={source ?? ""}
        onchange={(event) =>
          onSource(offered.find((id) => id === event.currentTarget.value) ?? null)}
      >
        <option value="">{t("photo.source.all")}</option>
        {#each offered as id (id)}
          <option value={id}>{photoSourceInfo[id].name}</option>
        {/each}
      </select>
    </div>
  </header>

  <div class={["flex min-h-0 flex-1 flex-col @3xl/pane:flex-row"]}>
    <main aria-busy={busy} class={["min-h-0 flex-1 overflow-y-auto"]}>
      {#if failure}
        <div role="alert" class={["flex flex-col items-center gap-3 px-3 py-10 text-center"]}>
          <p class={["text-sm"]}>{failure}</p>
          <button
            type="button"
            class={[
              "border border-line-structure px-3 py-1.5 text-sm hover:bg-accent-hover",
              focus,
            ]}
            onclick={onRetry}
          >
            {t("retry")}
          </button>
        </div>
      {:else if items === null}
        <p class={["px-3 py-10 text-center text-sm text-surface-700-300"]}>{t("photo.loading")}</p>
      {:else if items.length === 0}
        <p
          class={[
            "flex flex-col items-center gap-2 px-3 py-10 text-center text-sm text-surface-700-300",
          ]}
        >
          <Glyph name="search" />{t("photo.empty")}
        </p>
      {:else}
        {#if query === "" && kind !== "texture"}
          <!-- 무엇을 찾을지 떠오르지 않을 때 누르는 업무 주제. 찾기 시작하면 사라진다. -->
          <div
            role="group"
            aria-label={t("photo.topics")}
            class={["grid grid-cols-4 gap-px border-b border-line-division bg-line-hair"]}
          >
            {#each photoTopics as topic (topic)}
              <button
                type="button"
                class={["h-9 truncate bg-surface-50-950 px-1 text-xs hover:bg-accent-hover", focus]}
                onclick={() => onQuery(t(topic))}
              >
                {t(topic)}
              </button>
            {/each}
          </div>
        {/if}
        <ul
          bind:this={list}
          {@attach ahead.watch}
          aria-label={t("photo.results")}
          class={[
            "grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-px bg-line-hair",
            busy && "opacity-60",
          ]}
        >
          {#each items as photo, index (photoKey(photo))}
            {const key = $derived(photoKey(photo))}
            {const on = $derived(selected !== null && photoKey(selected) === key)}
            <li class={["relative"]}>
              <button
                type="button"
                aria-label={photo.title || photo.author}
                title={`${photo.title || photo.author} · ${photo.author}`}
                aria-pressed={on}
                tabindex={key === active ? 0 : -1}
                class={[
                  "block aspect-4/3 w-full",
                  drawn ? "bg-white" : "bg-surface-100-900",
                  focus,
                ]}
                onclick={() => {
                  cursor = key;
                  onSelect(key);
                }}
                ondblclick={() => onPick(photo)}
                onkeydown={(event) => onCellKey(event, index, photo)}
              >
                <img
                  src={photo.thumb}
                  alt=""
                  loading={index < ahead.eager ? "eager" : "lazy"}
                  decoding="async"
                  class={["size-full", drawn ? "object-contain" : "object-cover"]}
                />
                <!-- 그림이 테두리를 덮으므로 고른 표시를 그림 위에 얹는다. -->
                {#if on}
                  <span
                    aria-hidden="true"
                    class={["pointer-events-none absolute inset-0 border-3 border-accent"]}
                  ></span>
                {/if}
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </main>

    <section
      aria-label={t("insert.label")}
      class={[
        "@container border-t border-line-structure @3xl/pane:w-80 @3xl/pane:shrink-0 @3xl/pane:border-s @3xl/pane:border-t-0",
      ]}
    >
      {#if selected}
        <div class={["flex items-stretch border-b border-line-division"]}>
          <!-- 고른 사진이 바뀌면 그림을 새로 만든다. 그대로 두면 새 그림이 올 때까지 앞 사진이 남는다. -->
          {#key selected.preview}
            <img
              src={selected.preview}
              alt={t("insert.preview", { name: selected.title || selected.author })}
              class={[
                "h-24 w-1/2 shrink-0 object-contain",
                drawn ? "bg-white" : "bg-surface-100-900",
              ]}
            />
          {/key}
          <div class={["flex min-w-0 flex-1 flex-col justify-center gap-1 px-3 text-xs"]}>
            <a
              href={selected.authorUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={selected.author}
              class={["truncate text-sm font-semibold hover:underline"]}
            >
              {selected.author}
            </a>
            <a
              href={selected.pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              class={["truncate text-surface-700-300 underline"]}
            >
              {photoSourceInfo[selected.source].name}
            </a>
            {#if selected.width}
              <span class={["text-surface-700-300 tabular-nums"]}>
                {selected.width}×{selected.height}
              </span>
            {/if}
          </div>
        </div>
        {#if selected.credit}
          <p class={["border-b border-line-division px-3 py-1.5 text-xs text-surface-700-300"]}>
            {t("photo.creditAdded", { credit: selected.credit })}
          </p>
        {/if}
        <div class={["grid min-h-10 border-b border-line-division"]}>
          <StepSlider
            option={scaleOption}
            glyph="size"
            value={scale}
            onChange={(value) => onScale(Number(value))}
          />
        </div>
      {/if}
      <div class={["flex h-11 items-stretch"]}>
        <button
          type="button"
          aria-label={t("insert.button")}
          title={canInsert ? t("insert.button") : t("insert.outside")}
          class={[
            "flex flex-2 items-center justify-center bg-accent text-on-tone outline-offset-[-4px] hover:bg-accent-mid focus-visible:outline-2 focus-visible:outline-on-tone disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
          ]}
          disabled={!selected || !canInsert || working}
          onclick={onInsert}
        >
          <Glyph name="insert" />
          <span aria-hidden="true" class={["ms-2 truncate text-sm font-semibold"]}>
            {t("insert.label")}
          </span>
        </button>
        <button
          type="button"
          aria-label={t("photo.copy")}
          title={t("photo.copy")}
          class={[
            "flex-1 disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
            cell,
          ]}
          disabled={!selected || working}
          onclick={onCopy}
        >
          <Glyph name={copied ? "check" : "copy"} />
        </button>
      </div>
      <p role="status" class={["sr-only"]}>
        {copied ? t("insert.copied") : working ? t("photo.loading") : ""}
      </p>
      {#if error}
        <p
          role="alert"
          class={["border-t border-line-division px-3 py-1.5 text-xs text-error-700-300"]}
        >
          {error}
        </p>
      {/if}
      {#if sources.length > 0}
        <!-- 제공처가 많아도 격자를 가리지 않게 한 줄로 두고, 넘치면 옆으로 민다. -->
        <p
          class={[
            "overflow-x-auto border-t border-line-division px-3 py-1.5 text-xs whitespace-nowrap text-surface-700-300 [scrollbar-width:none]",
          ]}
        >
          {credit[0]}{#each sources as from, index (from)}{index > 0 ? ", " : ""}<a
              href={photoSourceInfo[from].url}
              target="_blank"
              rel="noopener noreferrer"
              class={["underline"]}
            >
              {photoSourceInfo[from].name}
            </a>{/each}{credit[1]}
          <!-- Openverse의 이용 조건이 밝히라는 말이다. -->
          {#if sources.includes("openverse")}<span>
              · {t("photo.openverse")}
            </span>{/if}
        </p>
      {/if}
    </section>
  </div>
</div>
