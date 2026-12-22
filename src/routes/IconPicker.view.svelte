<!-- @component 작업창 전체: 검색과 기록·도움말(대화 상자), 세트 고르기(대화 상자, 맨 위에 즐겨찾기, 디자인으로 거르기), 도움말에서 여는 건의(대화 상자), 칸 수, 아이콘 격자, 넣기 판(미리보기 옆에 별·색, 아래에 굵기, 설정 심볼 뒤에 배경·스타일·채움·크기). 이름표는 심볼이고 뜻은 툴팁에 둔다. 목록이 오기 전에는 격자 자리에 안내만 둔다. 검색어가 있으면 격자 맨 앞(맞는 것이 없으면 크게)에 "AI로 그리기" 칸이 서고, 그린 안은 격자 위 판에 보인다. 키보드: "/"는 검색 칸, Ctrl(⌘)+C는 복사, Esc는 고르기 풀기. 격자 안의 화살표와 Enter는 IconGrid가 받는다. -->
<script lang="ts">
  import { version } from "$app/env";
  import { untrack, type Snippet } from "svelte";
  import {
    countAcross,
    crossEntries,
    defaultValues,
    normalizeText,
    searchAcross,
    searchIcons,
    splitKey,
    type BackgroundShape,
    type ChoiceOption,
    type DesignLook,
    type IconCatalog,
    type IconLook,
    type IconSetOption,
    type IconSetDefinition,
    type OptionValue,
    type OptionValues,
    type SearchIndex,
    type SetSamples,
  } from "#lib/entities/icon-set/index.js";
  import { formatNumber, t, tOr, tSplit, type MessageKey } from "#lib/shared/i18n/index.js";
  import type { FavoriteIcon } from "./favorite-icons.svelte.js";
  import { favoriteSets } from "./icon-picker.svelte.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";
  import IconGrid from "./IconGrid.view.svelte";
  import InsertPanel from "./InsertPanel.view.svelte";
  import SetPicker from "./SetPicker.view.svelte";
  import type { RecentIcon } from "./recent-icons.svelte.js";

  type Columns = 2 | 3 | 4;

  type Props = {
    sets: readonly IconSetDefinition[];
    set: IconSetDefinition;
    /** 받는 중이거나 받지 못했으면 undefined. */
    catalog: IconCatalog | undefined;
    /** 목록을 받지 못한 까닭. 있으면 격자 자리에 다시 받기를 둔다. */
    failure: string | null;
    query: string;
    values: OptionValues;
    look: IconLook;
    selected: string | null;
    limit: number;
    columns: Columns;
    preview: string | null;
    canInsert: boolean;
    /** 도움말의 건의하기가 여는 대화 상자 안. 열 때만 그린다. */
    suggest?: Snippet;
    busy: boolean;
    /** 넣기나 복사가 실패한 까닭. */
    error: string | null;
    copied: boolean;
    /** 세트를 고른다. 세트 고르기에서 디자인을 걸렀으면 그 디자인 값도 함께 온다. */
    onSetChange: (id: string, values?: OptionValues) => void;
    /** 세트 고르기의 견본. 받는 중이면 undefined. */
    samples?: Record<string, SetSamples>;
    /** 세트 고르기를 열 때 부른다. 견본을 이때 받는다. */
    onSetsOpen?: () => void;
    /** 세트 하나에서 찾는지, 모든 세트에서 찾는지, 즐겨찾기를 보는지. 전체 세트와 즐겨찾기의 칸 이름은 `세트/아이콘`이다. */
    scope?: "set" | "all" | "favorites";
    /** 전체 세트의 그림 조각을 받을 때마다 오르는 수. 오르면 격자를 다시 그린다. */
    drawn?: number;
    /** 전체 세트 격자에 보이는 칸들. 그 그림 조각을 받게 한다. */
    onNeedDrawings?: (keys: { setId: string; name: string }[]) => void;
    /** 모든 세트의 찾기 목록. 전체 세트에서 찾거나 지금 세트에 맞는 아이콘이 없을 때 받는다. */
    searchIndex?: SearchIndex;
    /** 지금 세트에 맞는 아이콘이 없을 때 부른다. 찾기 목록을 이때 받는다. */
    onNeedIndex?: () => void;
    /** 넣거나 복사한 아이콘. 새것부터. */
    recent?: RecentIcon[];
    /** 기록의 아이콘을 그때의 세트 값으로 다시 고른다. */
    onRestore?: (icon: RecentIcon) => void;
    onClearRecent?: () => void;
    onQuery: (query: string) => void;
    onOption: (key: string, value: OptionValue) => void;
    onLook: (change: Partial<IconLook>) => void;
    onSelect: (name: string) => void;
    onPick: (name: string) => void;
    onMore: () => void;
    onColumns: (columns: Columns) => void;
    onInsert: () => void;
    onCopy: () => void;
    onRetry: () => void;
    /** "AI로 그리기" 칸. 인자가 true면 넓게(맞는 아이콘이 없을 때) 그린다. 없으면 칸을 두지 않는다(체험 작업창). */
    aiTile?: Snippet<[big: boolean]>;
    /** AI로 그린 안의 판. 격자 위에 둔다. */
    aiPanel?: Snippet;
    /** AI 그림을 골랐으면 그 이름과 제 색인지. 넣기 판이 세트 설정 없이 그것을 보인다. */
    aiPicked?: { name: string; fixedColor: boolean } | null;
    /** 내 AI 아이콘(넣거나 복사한 AI 그림). 기록 대화 상자 위쪽에 보인다. */
    myAi?: { key: string; name: string; url: string; fixedColor: boolean }[];
    onRestoreAi?: (key: string) => void;
    onClearAi?: () => void;
    /** 여러 개 고른 칸들(Shift·Ctrl 누르기). */
    marked?: string[];
    /** 여러 개 고르기. 없으면 격자는 한 개만 고른다. */
    onMark?: (names: string[], primary: string | null) => void;
    /** 고른 것을 모두 푼다(Esc). */
    onClear?: () => void;
    /** 별을 누른 아이콘. 새것부터. */
    favorites?: FavoriteIcon[];
    /** 고른 아이콘의 별을 켜거나 끈다. 없으면 별을 두지 않는다. */
    onStar?: () => void;
    /** 넣기 판의 최근 쓴 색. */
    recentColors?: string[];
  };

  let {
    sets,
    set,
    catalog,
    failure,
    query,
    values,
    look,
    selected,
    limit,
    columns,
    preview,
    canInsert,
    busy,
    error,
    copied,
    onSetChange,
    onQuery,
    onOption,
    onLook,
    onSelect,
    onPick,
    onMore,
    onColumns,
    onInsert,
    onCopy,
    onRetry,
    suggest,
    samples,
    onSetsOpen,
    searchIndex,
    onNeedIndex,
    scope = "set",
    drawn = 0,
    onNeedDrawings,
    recent = [],
    onRestore,
    onClearRecent,
    aiTile,
    aiPanel,
    aiPicked = null,
    myAi = [],
    onRestoreAi,
    onClearAi,
    marked = [],
    onMark,
    onClear,
    favorites = [],
    onStar,
    recentColors = [],
  }: Props = $props();

  /** 검색어가 있으면 "AI로 그리기" 칸을 둔다. */
  const askAi = $derived(Boolean(aiTile) && query.trim() !== "");
  const myAiKeys = $derived(
    myAi.map((item) => ({ name: item.key, tags: [], category: "", popularity: 0 })),
  );
  function restoreAi(key: string): void {
    onRestoreAi?.(key);
    historyBox?.close();
  }

  const everywhere = $derived(scope === "all");
  const favored = $derived(scope === "favorites");
  /** 칸 이름이 `세트/아이콘`인지(전체 세트와 즐겨찾기). */
  const crossed = $derived(scope !== "set");

  /** 즐겨찾기에 든 칸인지. 세트 하나에서는 지금 세트, 그 밖에서는 `세트/아이콘`으로 찾는다. */
  const starredKeys = $derived(new Set(favorites.map((item) => `${item.setId}/${item.name}`)));
  const isStarred = (key: string) => starredKeys.has(crossed ? key : `${set.id}/${key}`);
  /** 즐겨찾기 격자의 칸들. 검색어가 있으면 이름이나 세트 이름으로 거른다. */
  const favoriteEntries = $derived.by(() => {
    const words = normalizeText(query).split(/\s+/).filter(Boolean);
    return favorites
      .filter((item) => {
        const owner = sets.find((candidate) => candidate.id === item.setId);
        if (!owner) return false;
        const text = normalizeText(`${item.name} ${titleOf(owner)}`);
        return words.every((word) => text.includes(word));
      })
      .map((item) => ({
        name: `${item.setId}/${item.name}`,
        tags: [],
        category: "",
        popularity: 0,
      }));
  });
  $effect(() => {
    if (!favored || favorites.length === 0) return;
    // 받기는 이 효과의 의존에 들지 않게 한다. 받은 뒤 오르는 drawn이 이 효과를 다시 부르지 않는다.
    const keys = favorites.map((item) => ({ setId: item.setId, name: item.name }));
    untrack(() => onNeedDrawings?.(keys));
  });
  const favoritePreview = $derived.by(() => {
    void drawn;
    return (key: string) => {
      const found = setOf(key);
      if (!found) return "";
      const saved = favorites.find(
        (item) => item.setId === found.owner.id && item.name === found.name,
      );
      return found.owner.svgUrl(found.name, { ...defaultValues(found.owner), ...saved?.values });
    };
  });

  /** 검색 칸. "/"를 누르면 이리로 온다. */
  let searchInput: HTMLInputElement | undefined = $state();
  /** 작업창 뿌리. 만들기 탭에 가려져 있으면 단축키를 받지 않는다. */
  let root: HTMLDivElement | undefined = $state();
  /** 글을 치는 칸이면 true. 그 안에서는 "/"와 복사, Esc를 칸에 맡긴다. */
  const typing = (target: EventTarget | null) =>
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement &&
      !["button", "checkbox", "color", "radio", "range"].includes(target.type)) ||
    (target instanceof HTMLElement && target.isContentEditable);
  function onWindowKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || !root?.checkVisibility()) return;
    if (document.querySelector("dialog[open]")) return;
    if (typing(event.target)) return;
    const command = event.ctrlKey || event.metaKey;
    if (event.key === "/" && !command && !event.altKey) {
      event.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    } else if (event.key === "Escape" && (selected || aiPicked || marked.length > 0)) {
      event.preventDefault();
      onClear?.();
    } else if (
      command &&
      !event.altKey &&
      !event.shiftKey &&
      event.key.toLowerCase() === "c" &&
      (selected || aiPicked) &&
      !window.getSelection()?.toString()
    ) {
      event.preventDefault();
      onCopy();
    }
  }

  /** 세트 고르기 대화 상자와, 그 안에서 거른 디자인. 다시 열어도 거른 디자인이 남는다. */
  let setsBox: HTMLDialogElement | undefined = $state();
  let setFilter = $state<DesignLook | "all">("all");
  function openSets(): void {
    onSetsOpen?.();
    setsBox?.showModal();
  }

  /**
   * 검색어 디바운스. 칠 때마다 찾으면 한글은 자모마다, 전체 세트는 5만여 개를 거듭 뒤져 입력이 끊긴다. 입력이
   * `searchDelay`ms 멈추면 한 번 찾는다. 칸에는 친 글이 바로 보인다.
   */
  const searchDelay = 200;
  let pending: ReturnType<typeof setTimeout> | undefined;
  function typed(text: string, delay = searchDelay): void {
    clearTimeout(pending);
    pending = setTimeout(() => onQuery(text), delay);
  }
  $effect(() => () => clearTimeout(pending));

  const columnChoices: Columns[] = [2, 3, 4];

  /** 이름 대신 도형으로 보인다. 없음은 선, 나머지는 면이다. */
  const backgrounds: { value: BackgroundShape; label: MessageKey; shape: string }[] = [
    { value: "none", label: "background.none", shape: "border border-dashed border-current" },
    { value: "square", label: "background.square", shape: "bg-current" },
    { value: "rounded", label: "background.rounded", shape: "rounded-[20%] bg-current" },
    { value: "circle", label: "background.circle", shape: "rounded-full bg-current" },
  ];
  /** 세트 이름. 한국어로 붙인 설명(예: "(브랜드 로고)")은 지금 언어로 바꾼다. */
  const titleOf = (target: IconSetDefinition) => tOr(`setTitle.${target.id}`, target.title);
  /** 도움말 대화 상자. 뒤를 흐리게 덮고, X나 Esc나 바깥을 누르면 닫는다. */
  let help: HTMLDialogElement | undefined = $state();
  /** 도움말의 단축키 표: 심볼, 키, 짧은 뜻. 맥은 Ctrl 대신 ⌘이다. */
  const command =
    typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
  const shortcuts: { glyph: GlyphName; keys: string[]; label: MessageKey }[] = $derived([
    { glyph: "search", keys: ["/"], label: "keys.search" },
    { glyph: "pointer", keys: ["←", "↑", "→", "↓"], label: "keys.move" },
    { glyph: "insert", keys: ["Enter"], label: "keys.insert" },
    { glyph: "insert", keys: [t("keys.double")], label: "keys.insert" },
    { glyph: "copy", keys: [command, "C"], label: "keys.copy" },
    { glyph: "grid", keys: ["Shift", command], label: "keys.many" },
    { glyph: "close", keys: ["Esc"], label: "keys.clear" },
    { glyph: "star", keys: [], label: "keys.star" },
  ]);
  /** 건의 대화 상자. 열려 있는 동안만 안을 그려, 열 때마다 내 건의를 새로 받는다. */
  let suggestBox: HTMLDialogElement | undefined = $state();
  let suggesting = $state(false);
  function openSuggest(): void {
    help?.close();
    suggesting = true;
    suggestBox?.showModal();
  }

  /** 기록 대화 상자. 열 때 기록의 그림 조각을 받는다. */
  let historyBox: HTMLDialogElement | undefined = $state();
  function openHistory(): void {
    if (recent.length > 0) untrack(() => onNeedDrawings?.(recent));
    historyBox?.showModal();
  }
  const recentKeys = $derived(
    recent.map((icon) => ({
      name: `${icon.setId}/${icon.name}`,
      tags: [],
      category: "",
      popularity: 0,
    })),
  );
  /** 기록의 칸을 누르면 그 아이콘을 다시 고르고 닫는다. 첫 누름에 닫히므로 두 번 누르기는 따로 두지 않는다. */
  function restoreRecent(key: string): void {
    const icon = recent.find((item) => `${item.setId}/${item.name}` === key);
    if (icon) onRestore?.(icon);
    historyBox?.close();
  }
  const recentPreview = $derived.by(() => {
    void drawn;
    return (key: string) => {
      const icon = recent.find((item) => `${item.setId}/${item.name}` === key);
      const owner = icon && sets.find((candidate) => candidate.id === icon.setId);
      return icon && owner
        ? owner.svgUrl(icon.name, { ...defaultValues(owner), ...icon.values })
        : "";
    };
  });

  /** 전체 세트의 칸들. 찾기 목록이 오면 한 번만 편다. */
  const allEntries = $derived(everywhere && searchIndex ? crossEntries(searchIndex) : []);
  const results = $derived(
    favored
      ? favoriteEntries
      : everywhere
        ? searchIndex
          ? searchAcross(allEntries, query)
          : []
        : catalog
          ? searchIcons(catalog.icons, query)
          : [],
  );
  /** 지금 세트에 없을 때 다른 세트에 맞는 수. 찾기 목록을 받기 전이면 undefined. */
  const nothingHere = $derived(
    !crossed && Boolean(catalog) && results.length === 0 && query.trim() !== "",
  );
  $effect(() => {
    if ((nothingHere || everywhere) && !searchIndex) onNeedIndex?.();
  });

  /** 전체 세트의 칸: 그 세트의 기본값으로 그린다. 조각을 받으면(drawn) 다시 만든다. */
  const setOf = (key: string) => {
    const parts = splitKey(key);
    const owner = parts && sets.find((candidate) => candidate.id === parts.setId);
    return parts && owner ? { owner, name: parts.name } : null;
  };
  const crossPreview = $derived.by(() => {
    void drawn;
    return (key: string) => {
      const found = setOf(key);
      return found ? found.owner.svgUrl(found.name, defaultValues(found.owner)) : "";
    };
  });
  /** 넣기 판의 이름: 판이 좁아 아이콘 이름을 앞에 둔다. */
  const panelLabel = (key: string) => {
    const found = setOf(key);
    return found ? `${found.name} · ${titleOf(found.owner)}` : key;
  };
  const crossLabel = (key: string) => {
    const found = setOf(key);
    // 같은 이름이 여러 세트에서 나오므로 세트를 앞에 둔다.
    return found ? `${titleOf(found.owner)} · ${found.name}` : key;
  };
  $effect(() => {
    if (!everywhere) return;
    const keys = results.slice(0, limit).flatMap((icon) => splitKey(icon.name) ?? []);
    // 받기는 이 효과의 의존에 들지 않게 한다. 받은 뒤 오르는 drawn이 이 효과를 다시 부르지 않는다.
    if (keys.length > 0) untrack(() => onNeedDrawings?.(keys));
  });
  const elsewhere = $derived(
    nothingHere && searchIndex ? countAcross(searchIndex, query, set.id) : undefined,
  );

  /** 세트가 넣기 판에 꺼낸 값과, 접힌 설정에 남는 값. */
  const inPanel = (option: IconSetOption): option is ChoiceOption =>
    option.kind === "choice" && option.placement === "panel";
  /** 설정이 따르는 세트의 값들. 전체 세트에서 아직 칸을 고르지 않았으면 어느 세트의 것도 아니어서 비운다. */
  const setOptions = $derived(crossed && !selected ? [] : set.options);
  const panelOptions = $derived(setOptions.filter(inPanel));
  // 술어 함수를 뒤집어 쓰면 타입이 토글만 남게 좁혀지므로 조건을 그대로 적는다.
  /** 고른 아이콘에서 골라도 모양이 바뀌지 않는 값(세트 목록의 inert). 고르지 않았으면 비어 있다. */
  const inert = $derived(
    (selected && catalog?.icons.find((icon) => icon.name === selected)?.inert) || {},
  );
  const works = (key: string, value: OptionValue) => !inert[key]?.includes(value);
  /**
   * 설정 줄. 고른 아이콘에서 바뀌지 않는 값은 빼고, 남는 값이 기본값 하나뿐이면 그 설정을 통째로 뺀다. 고른 값이
   * 이 아이콘에서 빠졌으면 화면에는 기본값을 보인다(그 아이콘은 기본값과 같은 모양이다).
   */
  const settingOptions = $derived(
    setOptions
      .filter((option) => !(option.kind === "choice" && option.placement === "panel"))
      .map((option) =>
        option.kind === "choice"
          ? {
              ...option,
              choices: option.choices.filter(
                (choice) => choice.value === option.default || works(option.key, choice.value),
              ),
            }
          : option,
      )
      .map((option) => ({ ...option, label: tOr(`option.${option.key}`, option.label) }))
      .filter((option) =>
        option.kind === "choice" ? option.choices.length > 1 : works(option.key, !option.default),
      ),
  );
  const shownValue = (key: string, fallback: OptionValue) =>
    works(key, values[key]) ? values[key] : fallback;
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
          name="background"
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
  {#if settingOptions.length > 0 && !aiPicked}
    <div
      class={[
        "grid gap-px border-t border-line-division bg-line-division *:bg-surface-50-950",
        settingOptions.length > 1 ? "grid-cols-2" : "grid-cols-1",
      ]}
    >
      {#each settingOptions as option (option.key)}
        {#if option.kind === "choice"}
          <label class={["flex flex-col"]}>
            <span class={["px-3 pt-1.5 text-xs text-surface-700-300"]}>{option.label}</span>
            <select
              class={[
                "h-8 w-full pick cursor-pointer bg-surface-50-950 text-sm -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent",
              ]}
              value={shownValue(option.key, option.default)}
              onchange={(event) => {
                const choice = option.choices[event.currentTarget.selectedIndex];
                onOption(option.key, choice.value);
              }}
            >
              {#each option.choices as choice (choice.value)}
                <option value={choice.value}>
                  {tOr(`choice.${option.key}.${choice.value}`, choice.label)}
                </option>
              {/each}
            </select>
          </label>
        {:else}
          <label class={["flex cursor-pointer items-center justify-between px-3"]}>
            <span class={["text-sm"]}>{option.label}</span>
            <input
              type="checkbox"
              class={[
                "size-4 cursor-pointer appearance-none border border-line-structure outline-offset-2 checked:bg-accent focus-visible:outline-2 focus-visible:outline-accent",
              ]}
              checked={shownValue(option.key, option.default) === true}
              onchange={(event) => onOption(option.key, event.currentTarget.checked)}
            />
          </label>
        {/if}
      {/each}
    </div>
  {/if}
{/snippet}

<svelte:window onkeydown={onWindowKey} />

<!-- 좁으면 격자 아래에, 넓게 벌리면(48rem부터) 격자 옆에 넣기 판을 둔다. -->
<div
  bind:this={root}
  class={["@container/pane flex h-full flex-col bg-surface-50-950 text-surface-950-50"]}
>
  <header class={["border-b border-line-structure"]}>
    <div class={["flex h-11 items-stretch"]}>
      <label class={["group relative flex min-w-0 flex-1"]}>
        <span class={["sr-only"]}>{t("search.label")}</span>
        <input
          bind:this={searchInput}
          type="search"
          dir="auto"
          aria-keyshortcuts="/"
          class={[
            "peer w-full border-0 bg-transparent ps-3 pe-9 text-base text-ellipsis @max-[17.5rem]/pane:pe-2 @max-[17.5rem]/pane:text-sm -outline-offset-2 placeholder:text-surface-600-400 focus-visible:outline-2 focus-visible:outline-surface-950-50",
          ]}
          placeholder={t("search.placeholder")}
          value={query}
          oninput={(event) => typed(event.currentTarget.value)}
          onkeydown={(event) => {
            // Enter는 기다리지 않고 바로 찾는다.
            if (event.key === "Enter") typed(event.currentTarget.value, 0);
          }}
        />
        <!-- "/"로 검색 칸에 온다는 표시. 칸에 들어오거나 글이 있으면 숨긴다. -->
        <kbd
          aria-hidden="true"
          class={[
            "pointer-events-none absolute end-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center border border-surface-400-600 font-sans text-xs text-surface-700-300 peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden @max-[17.5rem]/pane:hidden",
          ]}
        >
          /
        </kbd>
      </label>
      <button
        type="button"
        aria-label={t("history.button")}
        title={t("history.tooltip")}
        aria-haspopup="dialog"
        class={[
          "flex w-11 shrink-0 @max-[17.5rem]/pane:w-9 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
        ]}
        onclick={openHistory}
      >
        <Glyph name="history" />
      </button>
      <button
        type="button"
        aria-label={t("help.button")}
        title={t("help.button")}
        aria-haspopup="dialog"
        class={[
          "flex w-11 shrink-0 @max-[17.5rem]/pane:w-9 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
        ]}
        onclick={() => help?.showModal()}
      >
        <Glyph name="help" />
      </button>
    </div>
    <div class={["flex h-9 items-stretch border-t border-line-division"]}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t("set.button", {
          set: favored ? t("set.favorites") : everywhere ? t("set.all") : titleOf(set),
        })}
        title={t("sets.title")}
        class={[
          "flex min-w-0 flex-1 items-center gap-1.5 px-3 text-xs -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
        ]}
        onclick={openSets}
      >
        {#if favored}<Glyph name="starred" size="size-4" />{/if}
        <span class={["truncate"]}>
          {favored
            ? t("set.favoritesCount", { count: favorites.length })
            : everywhere
              ? t("set.allCount", { count: sets.length })
              : titleOf(set)}
        </span>
        <span class={["ms-auto text-surface-700-300"]}><Glyph name="chevron" size="size-4" /></span>
      </button>
      <div role="radiogroup" aria-label={t("columns.label")} class={["flex"]}>
        {#each columnChoices as choice (choice)}
          <label
            title={t("columns.choice", { count: choice })}
            class={[
              "relative flex w-8 items-center justify-center @max-[17.5rem]/pane:w-7 border-s border-line-division -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent has-checked:has-focus-visible:outline-on-tone",
              choice === columns
                ? "bg-accent-mid text-on-tone"
                : "text-surface-600-400 hover:bg-accent-hover",
            ]}
          >
            <input
              type="radio"
              name="columns"
              aria-label={t("columns.choice", { count: choice })}
              class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
              value={choice}
              checked={choice === columns}
              onchange={() => onColumns(choice)}
            />
            <span aria-hidden="true" class={["flex h-3 w-4 gap-px"]}>
              {#each { length: choice }, bar (bar)}
                <span class={["flex-1 bg-current"]}></span>
              {/each}
            </span>
          </label>
        {/each}
      </div>
    </div>
  </header>

  <div class={["flex min-h-0 flex-1 flex-col @3xl/pane:flex-row"]}>
    <!-- 작업창이 낮아도 아이콘 한 줄 넘게 보이게 높이를 남긴다. 모자란 만큼은 넣기 판이 안에서 스크롤한다. -->
    <main class={["min-h-[min(9rem,40%)] min-w-0 flex-1 overflow-y-auto [scrollbar-width:none]"]}>
      {@render aiPanel?.()}
      {#if catalog && nothingHere}
        {const [before, after] = $derived(
          tSplit("elsewhere.nothing", "query", { set: titleOf(set) }),
        )}
        <section aria-label={t("elsewhere.label")} class={["flex flex-col"]}>
          <p class={["px-3 pt-8 pb-2 text-center text-sm"]}>
            {before}<strong>{t("elsewhere.quote", { text: query.trim() })}</strong>{after}
          </p>
          {#if askAi}
            <div class={["py-3"]}>{@render aiTile?.(true)}</div>
          {/if}
          {#if !elsewhere}
            <p class={["px-3 pb-8 text-center text-xs text-surface-700-300"]}>
              {t("elsewhere.searching")}
            </p>
          {:else if elsewhere.length === 0}
            <p class={["px-3 pb-8 text-center text-xs text-surface-700-300"]}>
              {t("elsewhere.none")}
            </p>
          {:else}
            <p class={["px-3 pb-3 text-center text-xs text-surface-700-300"]}>
              {t("elsewhere.found")}
            </p>
            <ul class={["divide-y divide-line-hair border-y border-line-division"]}>
              <li>
                <button
                  type="button"
                  class={[
                    "flex h-11 w-full items-center justify-between px-3 text-sm font-semibold -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
                  ]}
                  onclick={() => onSetChange("*")}
                >
                  <span>{t("elsewhere.all")}</span>
                  <span class={["shrink-0 text-xs font-normal text-surface-700-300 tabular-nums"]}>
                    {t("count", {
                      count: formatNumber(elsewhere.reduce((sum, other) => sum + other.count, 0)),
                    })}
                  </span>
                </button>
              </li>
              {#each elsewhere.slice(0, 6) as other (other.id)}
                {const target = $derived(sets.find((candidate) => candidate.id === other.id))}
                {#if target}
                  <li>
                    <button
                      type="button"
                      class={[
                        "flex h-11 w-full items-center justify-between px-3 text-sm -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
                      ]}
                      onclick={() => onSetChange(target.id)}
                    >
                      <span class={["truncate"]}>{titleOf(target)}</span>
                      <span class={["shrink-0 text-xs text-surface-700-300 tabular-nums"]}>
                        {t("elsewhere.view", { count: formatNumber(other.count) })}
                      </span>
                    </button>
                  </li>
                {/if}
              {/each}
            </ul>
          {/if}
        </section>
      {:else if favored}
        {#if favorites.length === 0}
          <p
            class={[
              "flex flex-col items-center gap-2 px-3 py-10 text-center text-sm text-surface-700-300",
            ]}
          >
            <Glyph name="star" />{t("favorites.empty")}
          </p>
        {:else}
          <IconGrid
            icons={results.slice(0, limit)}
            total={results.length}
            {selected}
            {columns}
            previewUrl={favoritePreview}
            {onSelect}
            {onPick}
            {onMore}
            fixedColor={(key) => setOf(key)?.owner.fixedColor ?? false}
            label={crossLabel}
            lead={askAi ? aiLead : undefined}
            {marked}
            {onMark}
          />
        {/if}
      {:else if everywhere}
        {#if !searchIndex}
          <p class={["px-3 py-10 text-center text-sm text-surface-700-300"]}>
            {t("loading.index")}
          </p>
        {:else if results.length === 0 && askAi}
          <p class={["px-3 pt-8 pb-3 text-center text-sm text-surface-700-300"]}>
            {t("grid.empty")}
          </p>
          {@render aiTile?.(true)}
        {:else}
          <IconGrid
            icons={results.slice(0, limit)}
            total={results.length}
            {selected}
            {columns}
            previewUrl={crossPreview}
            {onSelect}
            {onPick}
            {onMore}
            fixedColor={(key) => setOf(key)?.owner.fixedColor ?? false}
            label={crossLabel}
            lead={askAi ? aiLead : undefined}
            {marked}
            {onMark}
            starred={isStarred}
          />
        {/if}
      {:else if catalog}
        <IconGrid
          icons={results.slice(0, limit)}
          total={results.length}
          {selected}
          {columns}
          previewUrl={(name) => set.svgUrl(name, values)}
          {onSelect}
          {onPick}
          {onMore}
          fixedColor={set.fixedColor ?? false}
          lead={askAi ? aiLead : undefined}
          {marked}
          {onMark}
          starred={isStarred}
        />
      {:else if failure}
        <div role="alert" class={["flex flex-col gap-2 p-3 text-sm"]}>
          <p class={["font-semibold"]}>{t("failure.catalog")}</p>
          <p class={["text-xs break-all text-surface-700-300"]}>{failure}</p>
          <button
            type="button"
            class={[
              "mt-2 h-10 bg-accent text-on-tone outline-offset-2 hover:bg-accent-mid focus-visible:outline-2 focus-visible:outline-accent",
            ]}
            onclick={onRetry}
          >
            {t("retry")}
          </button>
        </div>
      {:else}
        <p class={["px-3 py-10 text-center text-sm text-surface-700-300"]}>
          {t("loading.catalog")}
        </p>
      {/if}
    </main>

    <InsertPanel
      name={aiPicked ? aiPicked.name : selected && crossed ? panelLabel(selected) : selected}
      {preview}
      {look}
      options={aiPicked ? [] : panelOptions}
      {values}
      {onOption}
      {canInsert}
      {busy}
      {error}
      {copied}
      {onLook}
      {onInsert}
      {onCopy}
      fixedColor={aiPicked ? aiPicked.fixedColor : (set.fixedColor ?? false)}
      settings={aiPicked?.fixedColor ? undefined : lookSettings}
      copyLabel={aiPicked?.fixedColor ? t("ai.copyPng") : undefined}
      sized
      count={aiPicked ? 1 : Math.max(1, marked.length)}
      starred={!aiPicked && selected && onStar ? isStarred(selected) : undefined}
      {onStar}
      {recentColors}
    />
  </div>
</div>

{#snippet aiLead()}
  {@render aiTile?.(false)}
{/snippet}

<dialog
  bind:this={help}
  aria-labelledby="help-title"
  class={[
    "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-sm overflow-y-auto border border-line-structure bg-surface-50-950 text-surface-950-50 shadow-xl backdrop:bg-surface-950/30 backdrop:backdrop-blur-sm",
  ]}
  onclick={(event) => {
    // 대화 상자 바깥(흐린 뒤)을 누르면 닫는다.
    if (event.target === help) help.close();
  }}
>
  <div class={["flex h-11 items-stretch border-b border-line-structure"]}>
    <h2 id="help-title" class={["flex flex-1 items-center px-3 text-sm font-semibold"]}>
      {t("help.title")}
    </h2>
    <button
      type="button"
      aria-label={t("close")}
      title={t("close")}
      class={[
        "flex w-11 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
      ]}
      onclick={() => help?.close()}
    >
      <Glyph name="close" />
    </button>
  </div>
  <dl
    aria-label={t("keys.title")}
    class={[
      "grid grid-cols-[minmax(0,auto)_minmax(5rem,1fr)] gap-px border-b border-line-division bg-line-division text-xs *:flex *:min-h-9 *:items-center *:bg-surface-50-950 *:px-3 *:py-1.5",
    ]}
  >
    {#each shortcuts as shortcut (shortcut.label + shortcut.keys.join())}
      <dt class={["flex-wrap gap-2"]}>
        <Glyph name={shortcut.glyph} />
        {#each shortcut.keys as key (key)}
          <kbd
            class={[
              "flex h-5 min-w-5 items-center justify-center border border-surface-400-600 px-1 font-sans text-xs",
            ]}
          >
            {key}
          </kbd>
        {/each}
      </dt>
      <dd>{t(shortcut.label)}</dd>
    {/each}
  </dl>
  <button
    type="button"
    class={[
      "flex h-9 w-full items-center justify-between px-3 text-sm font-semibold -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
    ]}
    onclick={openSuggest}
  >
    {t("help.suggest")}
    <span class={["text-xs font-normal text-surface-700-300"]}>{t("help.suggestNote")}</span>
  </button>
  <p class={["flex h-9 border-t border-line-division items-center justify-between px-3 text-xs"]}>
    <span class={["text-surface-700-300"]}>{t("help.icons")}</span>
    <a
      class={["flex h-full items-center underline"]}
      href={set.homepage}
      target="_blank"
      rel="noreferrer"
    >
      {titleOf(set)}
    </a>
  </p>
  <p class={["flex h-9 border-t border-line-division items-center justify-between px-3 text-xs"]}>
    <span class={["text-surface-700-300"]}>{t("help.license")}</span>
    <a
      class={["flex h-full items-center underline"]}
      href={set.license.url}
      target="_blank"
      rel="noreferrer"
    >
      {set.license.name}
    </a>
  </p>
  <p class={["flex h-9 items-center justify-between border-t border-line-division px-3 text-xs"]}>
    <span class={["text-surface-700-300"]}>{t("help.version")}</span>
    <span class={["tabular-nums select-all"]}>{version}</span>
  </p>
  {#if set.kind === "logo"}
    <p class={["border-t border-line-division px-3 py-2 text-xs text-surface-700-300"]}>
      {t("help.logo")}
    </p>
  {/if}
</dialog>

<dialog
  bind:this={historyBox}
  aria-labelledby="history-title"
  class={[
    "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-sm overflow-y-auto border border-line-structure bg-surface-50-950 text-surface-950-50 shadow-xl backdrop:bg-surface-950/30 backdrop:backdrop-blur-sm",
  ]}
  onclick={(event) => {
    if (event.target === historyBox) historyBox.close();
  }}
>
  <div
    class={[
      "sticky top-0 z-10 flex h-11 items-stretch border-b border-line-structure bg-surface-50-950",
    ]}
  >
    <h2
      id="history-title"
      title={t("history.tooltip")}
      class={["flex flex-1 items-center gap-1.5 px-3 text-sm font-semibold"]}
    >
      <Glyph name="history" />{t("history.title")}
    </h2>
    {#if recent.length > 0}
      <button
        type="button"
        class={[
          "border-s border-line-division px-3 text-xs -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
        ]}
        onclick={() => onClearRecent?.()}
      >
        {t("history.clear")}
      </button>
    {/if}
    <button
      type="button"
      aria-label={t("close")}
      title={t("close")}
      class={[
        "flex w-11 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
      ]}
      onclick={() => historyBox?.close()}
    >
      <Glyph name="close" />
    </button>
  </div>
  {#if myAi.length > 0}
    <section aria-labelledby="my-ai-title" class={["border-b border-line-structure"]}>
      <div class={["flex h-9 items-stretch border-b border-line-division"]}>
        <h3
          id="my-ai-title"
          class={["flex flex-1 items-center gap-1.5 px-3 text-xs font-semibold"]}
        >
          <Glyph name="spark" />{t("myAi.title")}
        </h3>
        <button
          type="button"
          class={[
            "border-s border-line-division px-3 text-xs -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
          ]}
          onclick={() => onClearAi?.()}
        >
          {t("history.clear")}
        </button>
      </div>
      <IconGrid
        icons={myAiKeys}
        total={myAiKeys.length}
        selected={null}
        columns={3}
        previewUrl={(key) => myAi.find((item) => item.key === key)?.url ?? ""}
        onSelect={restoreAi}
        onPick={restoreAi}
        onMore={() => {}}
        fixedColor={(key) => myAi.find((item) => item.key === key)?.fixedColor ?? false}
        label={(key) => myAi.find((item) => item.key === key)?.name ?? key}
      />
    </section>
  {/if}
  {#if recent.length === 0}
    <p
      class={[
        "flex flex-col items-center gap-2 px-3 py-10 text-center text-sm text-surface-700-300",
      ]}
    >
      <Glyph name="history" />{t("history.empty")}
    </p>
  {:else}
    <IconGrid
      icons={recentKeys}
      total={recentKeys.length}
      selected={null}
      columns={3}
      previewUrl={recentPreview}
      onSelect={restoreRecent}
      onPick={restoreRecent}
      onMore={() => {}}
      fixedColor={(key) => setOf(key)?.owner.fixedColor ?? false}
      label={crossLabel}
    />
  {/if}
</dialog>

<dialog
  bind:this={setsBox}
  aria-labelledby="sets-title"
  class={[
    // 거를 때마다 높이가 바뀌어 창이 위아래로 뛰지 않게 높이를 고정한다.
    "m-auto h-[calc(100dvh-2rem)] max-h-[44rem] w-[calc(100%-1.5rem)] max-w-sm overflow-y-auto border border-line-structure bg-surface-50-950 text-surface-950-50 shadow-xl backdrop:bg-surface-950/30 backdrop:backdrop-blur-sm",
  ]}
  onclick={(event) => {
    if (event.target === setsBox) setsBox.close();
  }}
>
  <div class={["sticky top-0 z-10 bg-surface-50-950"]}>
    <div class={["flex h-11 items-stretch border-b border-line-structure"]}>
      <h2 id="sets-title" class={["flex flex-1 items-center px-3 text-sm font-semibold"]}>
        {t("sets.title")}
      </h2>
      <button
        type="button"
        aria-label={t("close")}
        title={t("close")}
        class={[
          "flex w-11 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
        ]}
        onclick={() => setsBox?.close()}
      >
        <Glyph name="close" />
      </button>
    </div>
  </div>
  <SetPicker
    {sets}
    current={favored ? favoriteSets : everywhere ? "*" : set.id}
    favoriteCount={onStar ? favorites.length : undefined}
    {samples}
    filter={setFilter}
    onFilter={(filter) => (setFilter = filter)}
    onChoose={(id, chosen) => {
      onSetChange(id, chosen);
      setsBox?.close();
    }}
  />
</dialog>

<dialog
  bind:this={suggestBox}
  aria-labelledby="suggest-title"
  class={[
    "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-sm overflow-y-auto border border-line-structure bg-surface-50-950 text-surface-950-50 shadow-xl backdrop:bg-surface-950/30 backdrop:backdrop-blur-sm",
  ]}
  onclick={(event) => {
    if (event.target === suggestBox) suggestBox.close();
  }}
  onclose={() => (suggesting = false)}
>
  <div class={["flex h-11 items-stretch border-b border-line-structure"]}>
    <h2 id="suggest-title" class={["flex flex-1 items-center px-3 text-sm font-semibold"]}>
      {t("suggest.title")}
    </h2>
    <button
      type="button"
      aria-label={t("close")}
      title={t("close")}
      class={[
        "flex w-11 items-center justify-center border-s border-line-division -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
      ]}
      onclick={() => suggestBox?.close()}
    >
      <Glyph name="close" />
    </button>
  </div>
  {#if suggesting}{@render suggest?.()}{/if}
</dialog>
