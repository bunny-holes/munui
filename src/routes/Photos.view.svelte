<!-- @component 사진 탭: 검색, 갈래·주제·제공처 고르기, 사진 격자, 넣는 크기, 넣기와 복사. 한 번 누르면 고르고, 두 번 누르거나 Enter면 바로 넣는다. 좁은 작업창에서 격자를 넓게 쓰려고 고르는 것은 모두 심볼 한 줄에 두고, 작가와 출처, 제공처는 도움말(PhotoHelp)에 둔다. 열 화면 앞서 다음 쪽을 저절로 받는다. -->
<script lang="ts">
  import { tick, type Snippet } from "svelte";
  import {
    photoKey,
    photoKinds,
    photoQueryMax,
    photoScales,
    photoSourceInfo,
    type Photo,
    type PhotoKind,
    type PhotoSource,
  } from "#lib/entities/photo/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";
  import PhotoHelp from "./PhotoHelp.view.svelte";
  import { Reorder } from "./reorder.svelte.js";
  import { aheadScreens, ScrollAhead } from "./scroll-ahead.svelte.js";

  type Props = {
    query: string;
    kind: PhotoKind;
    /** 고른 제공처. null이면 전체다. */
    source: PhotoSource | null;
    /** 고를 수 있는 제공처. */
    offered: PhotoSource[];
    /** 첫 답이 오기 전에는 null. */
    items: Photo[] | null;
    /** 첫 쪽부터 다시 받는 중. 뒤에 붙일 쪽을 받는 동안은 아니다. */
    busy: boolean;
    /** 뒤쪽을 멀리 앞서 받아도 되는지. 제공처의 요청 한도가 적으면 아니다. */
    roomy?: boolean;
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
    /** 주제 단추. 없으면 검색과 같다. */
    onTopic?: (query: string) => void;
    /** 즐겨찾기를 보는 중. */
    favored?: boolean;
    favoriteCount?: number;
    /** 즐겨찾기를 열거나 닫는다. 없으면 별을 두지 않는다. */
    onFavored?: () => void;
    starred?: (photo: Photo) => boolean;
    onStar?: (photo: Photo) => void;
    /** 즐겨찾기의 사진을 다른 사진 앞으로 옮긴다(null이면 맨 뒤). */
    onReorder?: (key: string, before: string | null) => void;
    /** PowerPoint 밖인지. 넣기 자리에 복사 단추를 둔다. */
    outside?: boolean;
    /** 슬라이드에서 고른 틀에 할 일. */
    slideBar?: Snippet;
  };

  let {
    query,
    kind,
    source,
    offered,
    items,
    busy,
    roomy = true,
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
    onTopic = onQuery,
    favored = false,
    favoriteCount = 0,
    onFavored,
    starred = () => false,
    onStar,
    onReorder,
    outside = false,
    slideBar,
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

  /** Unsplash만 고르면 한 쪽이 서른 장이다. 모두가 함께 쓰는 요청 한도가 적은 동안에는 덜 앞서 받는다. */
  const ahead = new ScrollAhead(() => ({
    count: items?.length ?? 0,
    more: onMore,
    screens: source === "unsplash" && !roomy ? 3 : aheadScreens,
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
  const reorder = new Reorder(() => ({
    keys: (items ?? []).map(photoKey),
    onMove: onReorder,
  }));
  const topOf = (cell: HTMLElement) => cell.getBoundingClientRect().top;
  function onCellKey(event: KeyboardEvent, at: number, photo: Photo): void {
    if (event.key === "Enter") {
      event.preventDefault();
      onSelect(photoKey(photo));
      onPick(photo);
      return;
    }
    const cells = [...(list?.querySelectorAll<HTMLButtonElement>("button[data-cell]") ?? [])];
    const across = cells.filter((cell) => topOf(cell) === topOf(cells[0])).length;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    if (event.altKey && onReorder) {
      const to = reorder.nudge(photoKey(photo), step);
      cursor = photoKey(photo);
      // 칸이 옮겨 가며 잃은 포커스를 되돌린다.
      if (to !== null)
        void tick().then(() =>
          list?.querySelectorAll<HTMLButtonElement>("button[data-cell]")[to]?.focus(),
        );
      return;
    }
    const next = Math.min(Math.max(at + step, 0), cells.length - 1);
    cursor = items ? photoKey(items[next]) : null;
    cells[next].focus();
  }

  /** 그림은 바탕이 투명하고 검은 것이 많아, 어두운 테마에서도 흰 바탕에 자르지 않고 보인다. */
  const drawn = $derived(kind === "illustration");

  /** 누르면 바로 찾는 업무 주제. 좁으면 뒤의 둘을 감춘다. */
  const photoTopics = [
    "meeting",
    "teamwork",
    "growth",
    "city",
    "technology",
    "nature",
  ] as const satisfies readonly GlyphName[];
  let help = $state<ReturnType<typeof PhotoHelp>>();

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
    <div class={["flex h-11 items-stretch ps-(--tabs-w,0px)"]}>
      <label class={["flex min-w-0 flex-1"]}>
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
      <button
        type="button"
        aria-label={t("help.button")}
        title={t("help.button")}
        aria-haspopup="dialog"
        class={["w-11 shrink-0 border-s border-line-division @max-[19.5rem]/pane:w-9", cell]}
        onclick={() => help?.open()}
      >
        <Glyph name="help" />
      </button>
    </div>
    <div class={["flex h-9 items-stretch border-t border-line-division"]}>
      <div role="radiogroup" aria-label={t("photo.kind")} class={["flex w-27 shrink-0"]}>
        {#each photoKinds as value (value)}
          {@render choice(
            "photo-kind",
            t(`photo.kind.${value}`),
            kindGlyphs[value],
            !favored && kind === value,
            () => onKind(value),
          )}
        {/each}
      </div>
      <div
        role="group"
        aria-label={t("photo.topics")}
        class={["flex min-w-0 flex-1 border-s border-line-division"]}
      >
        {#if kind !== "texture"}
          {#each photoTopics as topic, index (topic)}
            {const word = $derived(t(`topic.${topic}`))}
            <button
              type="button"
              aria-label={word}
              title={word}
              aria-pressed={!favored && query === word}
              class={[
                "min-w-0 flex-1",
                cell,
                index > 3 && "@max-[19.5rem]/pane:hidden",
                !favored && query === word
                  ? "bg-surface-200-800 text-surface-950-50"
                  : "text-surface-700-300",
              ]}
              onclick={() => onTopic(!favored && query === word ? "" : word)}
            >
              <Glyph name={topic} />
            </button>
          {/each}
        {/if}
      </div>
      {#if onFavored}
        <button
          type="button"
          aria-label={t("set.favoritesCount", { count: favoriteCount })}
          title={t("set.favoritesCount", { count: favoriteCount })}
          aria-pressed={favored}
          class={[
            "w-9 shrink-0 border-s border-line-division",
            cell,
            favored ? "bg-surface-200-800 text-surface-950-50" : "text-surface-700-300",
          ]}
          onclick={onFavored}
        >
          <Glyph name={favored ? "starred" : "star"} />
        </button>
      {/if}
      <!-- 심볼 위에 투명한 고르기 칸을 얹는다. 누르면 제공처 목록이 펼쳐진다. -->
      <div
        class={[
          "relative flex w-11 shrink-0 items-center justify-center border-s border-line-division -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent @max-[19.5rem]/pane:w-9",
          source
            ? "bg-surface-200-800 text-surface-950-50"
            : "text-surface-700-300 hover:bg-accent-hover",
        ]}
      >
        <Glyph name="layers" />
        <select
          aria-label={t("photo.source")}
          title={source ? photoSourceInfo[source].name : t("photo.source.all")}
          class={[
            "absolute inset-0 pick size-full min-w-0 cursor-pointer overflow-hidden px-0 opacity-0",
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
    </div>
  </header>

  <div class={["flex min-h-0 flex-1 flex-col @3xl/pane:flex-row"]}>
    <main aria-busy={busy} class={["min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]"]}>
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
          {#if favored && favoriteCount === 0}
            <Glyph name="star" />{t("photo.favoritesEmpty")}
          {:else}
            <Glyph name="search" />{t("photo.empty")}
          {/if}
        </p>
      {:else}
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
            <li
              {...reorder.cell(key)}
              class={["group relative", reorder.dragged === key && "opacity-40"]}
            >
              {#if reorder.mark(key)}
                <span
                  aria-hidden="true"
                  class={[
                    "pointer-events-none absolute inset-y-0 z-10 w-0.75 bg-accent",
                    reorder.mark(key) === "before" ? "start-0" : "end-0",
                  ]}
                ></span>
              {/if}
              <button
                type="button"
                data-cell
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
                  draggable="false"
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
              {#if onStar && (on || starred(photo))}
                <button
                  type="button"
                  aria-label={starred(photo) ? t("favorite.remove") : t("favorite.add")}
                  title={starred(photo) ? t("favorite.remove") : t("favorite.add")}
                  aria-pressed={starred(photo)}
                  tabindex={on ? 0 : -1}
                  class={[
                    "absolute end-[3px] top-[3px] flex size-7 items-center justify-center bg-surface-950/75 text-surface-50 hover:bg-surface-950",
                    focus,
                  ]}
                  onclick={() => onStar(photo)}
                >
                  <Glyph name={starred(photo) ? "starred" : "star"} size="size-4" />
                </button>
              {/if}
              {#if photo.source === "unsplash"}
                <!-- Unsplash의 API 지침: 작가와 Unsplash를 사진 곁에 링크로 밝힌다. 가리키거나 고른 사진에만 띄워 격자를 가리지 않는다. -->
                <p
                  class={[
                    "absolute inset-x-[3px] bottom-[3px] flex-wrap gap-x-1 bg-surface-950/75 px-1.5 py-0.5 text-xs text-surface-50 group-focus-within:flex group-hover:flex",
                    on ? "flex" : "hidden",
                  ]}
                >
                  <a
                    href={photo.authorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabindex={on ? 0 : -1}
                    class={["max-w-full truncate underline", focus]}
                  >
                    {photo.author}
                  </a>
                  <span aria-hidden="true">/</span>
                  <a
                    href={photo.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabindex={on ? 0 : -1}
                    class={["underline", focus]}
                  >
                    {photoSourceInfo.unsplash.name}
                  </a>
                </p>
              {:else if on}
                <!-- 누르기를 가로채지 않게 글만 얹는다. 작가와 출처로 가는 링크는 도움말에 있다. -->
                <span
                  aria-hidden="true"
                  class={[
                    "pointer-events-none absolute inset-x-[3px] bottom-[3px] truncate bg-surface-950/75 px-1.5 py-0.5 text-xs text-surface-50",
                  ]}
                >
                  {photo.author}
                </span>
              {/if}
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
      {@render slideBar?.()}
      <div class={["flex h-11 items-stretch"]}>
        <button
          type="button"
          aria-label={outside ? t("photo.copy") : t("insert.button")}
          title={outside ? t("photo.copy") : canInsert ? t("insert.button") : t("insert.outside")}
          class={[
            "flex min-w-0 flex-1 items-center justify-center bg-accent text-on-tone outline-offset-[-4px] hover:bg-accent-mid focus-visible:outline-2 focus-visible:outline-on-tone disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
          ]}
          disabled={!selected || !(canInsert || outside) || working}
          onclick={outside ? onCopy : onInsert}
        >
          <Glyph name={outside ? (copied ? "check" : "copy") : "insert"} />
          <span aria-hidden="true" class={["ms-2 truncate text-sm font-semibold"]}>
            {outside ? t("insert.image") : t("insert.label")}
          </span>
        </button>
        {#if !outside}
          <!-- 슬라이드에서 사진이 차지하는 크기를 그림으로 고른다. -->
          <div
            role="radiogroup"
            aria-label={t("photo.scale")}
            class={["flex shrink-0 border-e border-line-division"]}
          >
            {#each photoScales as step (step)}
              <label
                title={`${t("photo.scale")} ${step}%`}
                class={[
                  "relative flex w-9 items-center justify-center -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent @max-[19.5rem]/pane:w-7",
                  scale === step
                    ? "bg-surface-200-800 text-surface-950-50"
                    : "text-surface-600-400 hover:bg-accent-hover",
                ]}
              >
                <input
                  type="radio"
                  name="photo-scale"
                  aria-label={`${step}%`}
                  class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
                  checked={scale === step}
                  onchange={() => onScale(step)}
                />
                <span
                  aria-hidden="true"
                  class={["flex h-3.5 w-5.5 items-center justify-center border border-current"]}
                >
                  <span class={["bg-current"]} style:width={`${step}%`} style:height={`${step}%`}
                  ></span>
                </span>
              </label>
            {/each}
          </div>
          <button
            type="button"
            aria-label={t("photo.copy")}
            title={t("photo.copy")}
            class={[
              "w-11 shrink-0 disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
              cell,
            ]}
            disabled={!selected || working}
            onclick={onCopy}
          >
            <Glyph name={copied ? "check" : "copy"} />
          </button>
        {/if}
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
    </section>
  </div>
</div>

<PhotoHelp bind:this={help} {selected} {offered} />
