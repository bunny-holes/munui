<!-- @component 작업창 전체: 검색과 기록·도움말(대화 상자), 세트 고르기(대화 상자, 맨 위에 즐겨찾기, 디자인으로 거르기), 도움말에서 여는 건의(대화 상자), 칸 수, 아이콘 격자, 넣기 판(미리보기 옆에 별·색, 아래에 배경과 굵기, 설정 심볼 뒤에 스타일·채움·크기). 이름표는 심볼이고 뜻은 툴팁에 둔다. 목록이 오기 전에는 격자 자리에 안내만 둔다. 키보드: "/"는 검색 칸, Ctrl(⌘)+C는 복사, Esc는 고르기 풀기. 격자 안의 화살표와 Enter는 IconGrid가 받는다. -->
<script lang="ts">
  import { version } from "$app/env";
  import { untrack, type Snippet } from "svelte";
  import { flagName } from "#lib/entities/flag/index.js";
  import {
    flagSet,
    countAcross,
    crossEntries,
    defaultValues,
    normalizeText,
    searchAcross,
    searchIcons,
    splitKey,
    withBackground,
    type BackgroundShape,
    type ChoiceOption,
    type DesignLook,
    type IconCatalog,
    type IconEntry,
    type IconLook,
    type IconSetOption,
    type IconSetDefinition,
    type OptionValue,
    type OptionValues,
    type SearchHint,
    type SearchIndex,
    type SetSamples,
  } from "#lib/entities/icon-set/index.js";
  import { formatNumber, locale, t, tOr, tSplit, type MessageKey } from "#lib/shared/i18n/index.js";
  import { favoriteSets } from "./icon-picker.svelte.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";
  import Choices from "./Choices.view.svelte";
  import PaneDialog from "./PaneDialog.view.svelte";
  import { cell, focus, primary, row } from "./pane-classes.js";
  import IconGrid from "./IconGrid.view.svelte";
  import InsertPanel from "./InsertPanel.view.svelte";
  import SetPicker from "./SetPicker.view.svelte";
  import type { SavedIcon } from "./saved-lists.svelte.js";

  type Columns = 2 | 3 | 4;

  type Props = {
    sets: readonly IconSetDefinition[];
    /** 설정과 넣기가 따르는 세트. 맨 앞에 끼운 국기를 고르면 국기 세트다. */
    set: IconSetDefinition;
    /** 격자에 보이는 세트와 그 값. 없으면 `set`과 `values`다. */
    home?: IconSetDefinition;
    homeValues?: OptionValues;
    /** 어느 세트를 보든 맨 앞에 끼우는 칸(`flags/kr`). 나라 이름을 쳤을 때 찬다. */
    guests?: string[];
    /** 다른 세트의 칸을 그릴 값. 국기는 지난번에 고른 모양이다. */
    valuesFor?: (set: IconSetDefinition) => OptionValues;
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
    /** 고른 아이콘에 배경마다 입힌 견본(data URL). 없으면 배경 칸에 도형만 보인다. */
    faces?: Record<BackgroundShape, string>;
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
    /** 검색어를 뜻 표로 읽은 것. 영어로 옮긴 말로도 찾게 한다. */
    hint?: SearchHint;
    /** 지금 세트에 맞는 아이콘이 없을 때 부른다. 찾기 목록을 이때 받는다. */
    onNeedIndex?: () => void;
    /** 넣거나 복사한 아이콘. 새것부터. */
    recent?: SavedIcon[];
    /** 기록의 아이콘을 그때의 세트 값으로 다시 고른다. */
    onRestore?: (icon: SavedIcon) => void;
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
    /** 여러 개 고른 칸들(Shift·Ctrl 누르기). */
    marked?: string[];
    /** 여러 개 고르기. 없으면 격자는 한 개만 고른다. */
    onMark?: (names: string[], primary: string | null) => void;
    /** 고른 것을 모두 푼다(Esc). */
    onClear?: () => void;
    /** 별을 누른 아이콘. 새것부터. */
    favorites?: SavedIcon[];
    /** 고른 아이콘의 별을 켜거나 끈다. 없으면 별을 두지 않는다. */
    onStar?: () => void;
    /** 넣기 판의 최근 쓴 색. */
    recentColors?: string[];
    /** 발표 자료의 테마 색. */
    themeColors?: string[];
    /** 즐겨찾기의 칸을 다른 칸 앞으로 옮긴다(null이면 맨 뒤). */
    onReorder?: (key: string, before: string | null) => void;
    /** 그림(PNG)으로 복사한다. PowerPoint 밖에서만 있고, 그때 넣기 단추 자리에 선다. */
    onCopyImage?: () => void;
    /** 슬라이드에서 고른 그림에 할 일. 고른 것이 있을 때만 넣기 판 위에 둔다. */
    slideBar?: Snippet;
  };

  let {
    sets,
    set,
    home = set,
    homeValues,
    guests = [],
    valuesFor = defaultValues,
    catalog,
    failure,
    query,
    values,
    look,
    selected,
    limit,
    columns,
    preview,
    faces,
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
    hint,
    onNeedIndex,
    scope = "set",
    drawn = 0,
    onNeedDrawings,
    recent = [],
    onRestore,
    onClearRecent,
    marked = [],
    onMark,
    onClear,
    favorites = [],
    onStar,
    recentColors = [],
    themeColors = [],
    onReorder,
    onCopyImage,
    slideBar,
  }: Props = $props();

  const everywhere = $derived(scope === "all");
  const favored = $derived(scope === "favorites");
  /** 칸 이름이 `세트/아이콘`인지(전체 세트와 즐겨찾기). */
  const crossed = $derived(scope !== "set");

  /** 즐겨찾기에 든 칸인지. 세트 하나에서는 지금 세트, 그 밖에서는 `세트/아이콘`으로 찾는다. */
  const starredKeys = $derived(new Set(favorites.map((item) => `${item.setId}/${item.name}`)));
  const isStarred = (key: string) => starredKeys.has(splitKey(key) ? key : `${home.id}/${key}`);
  /** 국기 칸이면 나라 코드. */
  const flagOf = (key: string) => {
    const { setId, name } = splitKey(key) ?? { setId: home.id, name: key };
    return setId === flagSet.id ? name : null;
  };
  /** 즐겨찾기 격자의 칸들. 검색어가 있으면 이름이나 세트 이름으로 거른다. */
  const favoriteEntries = $derived.by(() => {
    const words = normalizeText(query).split(/\s+/).filter(Boolean);
    return favorites
      .filter((item) => {
        const owner = sets.find((candidate) => candidate.id === item.setId);
        if (!owner) return false;
        const nation = owner.id === flagSet.id ? flagName(item.name, locale.wanted) : "";
        const text = normalizeText(`${item.name} ${nation} ${titleOf(owner)}`);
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
  /** 작업창 뿌리. 가려져 있으면 단축키를 받지 않는다. */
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
    } else if (event.key === "Escape" && (selected || marked.length > 0)) {
      event.preventDefault();
      onClear?.();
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

  /** 세트 고르기 대화 상자와, 그 안에서 거른 디자인. 다시 열어도 거른 디자인이 남는다. */
  let setsBox = $state<ReturnType<typeof PaneDialog>>();
  let setFilter = $state<DesignLook | "all">("all");
  function openSets(): void {
    onSetsOpen?.();
    setsBox?.open();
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
  /** 도움말 대화 상자. 뒤를 어둡게 덮고, X나 Esc나 바깥을 누르면 닫는다. */
  let help = $state<ReturnType<typeof PaneDialog>>();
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
    { glyph: "swap", keys: ["Alt", "←", "→"], label: "keys.reorder" },
  ]);
  /** 건의 대화 상자. 열려 있는 동안만 안을 그려, 열 때마다 내 건의를 새로 받는다. */
  let suggestBox = $state<ReturnType<typeof PaneDialog>>();
  let suggesting = $state(false);
  function openSuggest(): void {
    help?.close();
    suggesting = true;
    suggestBox?.open();
  }

  /** 기록 대화 상자. 열 때 기록의 그림 조각을 받는다. */
  let historyBox = $state<ReturnType<typeof PaneDialog>>();
  function openHistory(): void {
    if (recent.length > 0) untrack(() => onNeedDrawings?.(recent));
    historyBox?.open();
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
  const found = $derived<IconEntry[]>(
    favored
      ? favoriteEntries
      : everywhere
        ? searchIndex
          ? searchAcross(allEntries, query, hint)
          : []
        : catalog
          ? searchIcons(catalog.icons, query, hint)
          : [],
  );
  /** 격자의 칸: 나라 이름을 쳤으면 그 국기가 맨 앞이다. */
  const results = $derived<IconEntry[]>(
    guests.length === 0
      ? found
      : [
          ...guests.map((name) => ({ name, tags: [], category: "", popularity: 0 })),
          ...found.filter((icon) => !guests.includes(icon.name)),
        ],
  );
  /** 지금 세트에 없을 때 다른 세트에 맞는 수. 찾기 목록을 받기 전이면 undefined. */
  const nothingHere = $derived(
    !crossed && Boolean(catalog) && results.length === 0 && query.trim() !== "",
  );
  /** 조금만 맞으면 찾던 것이 아니기 쉽다("삼성"에 태블릿 하나). 목록 끝에 전체 세트로 가는 길을 둔다. */
  const fewHere = $derived(
    !crossed && query.trim() !== "" && results.length > 0 && results.length <= 24,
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
      return found ? found.owner.svgUrl(found.name, valuesFor(found.owner)) : "";
    };
  });
  /**
   * 칸 이름 → 사용자 언어의 이름(첫 검색어). 아이콘 이름은 영어라 뜻을 바로 읽게 앞에 보인다. 모르면 비어 있다. 전체 세트는
   * 8만 개라 보이는 칸만 만든다.
   */
  const localNames = $derived(
    new Map(
      (everywhere ? results.slice(0, limit) : (catalog?.icons ?? [])).flatMap((icon) =>
        icon.terms?.[0] ? [[icon.name, icon.terms[0]] as const] : [],
      ),
    ),
  );
  const localOf = (key: string) => {
    const code = flagOf(key);
    if (code) return flagName(code, locale.wanted);
    return favored ? undefined : localNames.get(key);
  };
  /** 넣기 판의 이름과 그 아래 작은 글: 사용자 언어의 이름, 영어 이름과 세트. */
  const panelLocal = (key: string) => {
    // 검색어를 바꿔 고른 아이콘이 결과에서 빠져도 이름은 그대로 둔다.
    const found = setOf(key);
    const row = found && searchIndex?.[found.owner.id]?.find(([name]) => name === found.name);
    return localOf(key) ?? row?.[1][0];
  };
  const panelName = (key: string) => panelLocal(key) ?? setOf(key)?.name ?? key;
  const panelDetail = (key: string) => {
    const found = setOf(key);
    const code = flagOf(key);
    if (code) return flagName(code, "en");
    const english = panelLocal(key) ? (found?.name ?? key) : "";
    return [english, found && titleOf(found.owner)].filter(Boolean).join(" · ");
  };
  /** 칸의 툴팁. 이름표가 보이는 넓은 칸에도 같은 글이 선다. */
  const cellLabel = (key: string) =>
    [localOf(key), flagOf(key) ? "" : key].filter(Boolean).join(" · ");
  const crossLabel = (key: string) => {
    const found = setOf(key);
    // 같은 이름이 여러 세트에서 나오므로 세트를 앞에 둔다.
    return found
      ? [titleOf(found.owner), localOf(key), flagOf(key) ? "" : found.name]
          .filter(Boolean)
          .join(" · ")
      : key;
  };
  $effect(() => {
    if (!everywhere) return;
    const keys = results.slice(0, limit).flatMap((icon) => splitKey(icon.name) ?? []);
    // 받기는 이 효과의 의존에 들지 않게 한다. 받은 뒤 오르는 drawn이 이 효과를 다시 부르지 않는다.
    if (keys.length > 0) untrack(() => onNeedDrawings?.(keys));
  });
  const elsewhere = $derived(
    nothingHere && searchIndex ? countAcross(searchIndex, query, home.id, hint) : undefined,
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
      .filter((option) => option.placement === undefined)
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
  /** 배경 자리에 두는 모양 고르기(국기). 고른 국기를 모양마다 그려 견주게 한다. */
  const shapes = $derived(
    setOptions.find(
      (option): option is ChoiceOption => option.kind === "choice" && option.placement === "shape",
    ),
  );
  const outline = $derived(
    setOptions.find((option) => option.kind === "toggle" && option.placement === "shape"),
  );
  const shapeSample = $derived.by(() => {
    const key = selected ?? results[0]?.name ?? "kr";
    return splitKey(key)?.name ?? key;
  });
  const shownValue = (key: string, fallback: OptionValue) =>
    works(key, values[key]) ? values[key] : fallback;
</script>

<!-- 칸마다 고른 아이콘을 그 배경으로 그려 보인다. 슬라이드가 대개 희어서 칸도 어두운 화면에서까지 희다. -->
{#snippet backdrop()}
  <div class={["grid h-10 grid-cols-5 gap-px bg-line-division"]}>
    <Choices
      label={t("background.label")}
      name="background"
      items={backgrounds.map((item) => ({ ...item, label: t(item.label) }))}
      value={look.background}
      onChoose={(shape) => onLook(withBackground(look, shape, set.fixedColor))}
      class="col-span-4 grid grid-cols-subgrid gap-px"
      cell={faces
        ? "bg-surface-50 text-surface-600 has-checked:bg-primary-50 has-checked:shadow-[inset_0_0_0_2px] has-checked:shadow-accent not-has-checked:hover:bg-surface-100"
        : "bg-surface-50-950 text-surface-600-400"}
    >
      {#snippet face(item)}
        {#if faces}
          <img
            src={faces[item.value]}
            alt=""
            draggable="false"
            class={[item.value === "none" ? "size-5" : "size-7"]}
          />
        {:else}
          <span aria-hidden="true" class={["size-4", item.shape]}></span>
        {/if}
      {/snippet}
    </Choices>
    <label
      class={["flex items-center justify-center bg-surface-50-950"]}
      title={t("background.color")}
    >
      <span class={["sr-only"]}>{t("background.color")}</span>
      <input
        type="color"
        class={["swatch size-5", look.background === "none" ? "opacity-25" : "cursor-pointer"]}
        value={look.backgroundColor}
        disabled={look.background === "none"}
        oninput={(event) => onLook({ backgroundColor: event.currentTarget.value })}
      />
    </label>
  </div>
{/snippet}

{#snippet shapeRow()}
  {#if shapes}
    <div class={["grid h-10 grid-cols-5 gap-px bg-line-division"]}>
      <Choices
        label={t("flag.shape")}
        name="flag-shape"
        items={shapes.choices.map(({ value }) => ({
          value: String(value),
          label: tOr(`flag.shape.${value}`, String(value)),
        }))}
        value={String(values[shapes.key])}
        onChoose={(shape) => onOption(shapes.key, shape)}
        class="col-span-4 grid grid-cols-subgrid gap-px"
        cell="bg-surface-50 text-surface-600 has-checked:bg-primary-50 has-checked:shadow-[inset_0_0_0_2px] has-checked:shadow-accent not-has-checked:hover:bg-surface-100"
      >
        {#snippet face(item)}
          <img
            src={set.svgUrl(shapeSample, { ...values, [shapes.key]: item.value })}
            alt=""
            draggable="false"
            class={["size-6 object-contain"]}
          />
        {/snippet}
      </Choices>
      {#if outline}
        {const on = $derived(values[outline.key] === true)}
        <button
          type="button"
          aria-label={t("flag.outline")}
          title={t("flag.outline")}
          aria-pressed={on}
          class={[cell, "w-full", on ? "bg-accent-low text-accent" : "bg-surface-50-950"]}
          onclick={() => onOption(outline.key, !on)}
        >
          <Glyph name="ring" />
        </button>
      {/if}
    </div>
  {/if}
{/snippet}

{#snippet lookSettings()}
  <div
    class={[
      "grid gap-px bg-line-division *:bg-surface-50-950",
      settingOptions.length > 1 ? "grid-cols-2" : "grid-cols-1",
    ]}
  >
    {#each settingOptions as option (option.key)}
      {#if option.kind === "choice"}
        <label class={["flex"]} title={option.label}>
          <span class={["sr-only"]}>{option.label}</span>
          <select
            class={[
              "h-9 w-full items-center pick cursor-pointer bg-surface-50-950 text-sm -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent",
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
        <label class={["flex h-9 cursor-pointer items-center justify-between px-3"]}>
          <span class={["text-sm"]}>{option.label}</span>
          <input
            type="checkbox"
            class={[
              "checkbox size-4 cursor-pointer rounded-none outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent",
            ]}
            checked={shownValue(option.key, option.default) === true}
            onchange={(event) => onOption(option.key, event.currentTarget.checked)}
          />
        </label>
      {/if}
    {/each}
  </div>
{/snippet}

<svelte:window onkeydown={onWindowKey} />

<!-- 좁으면 격자 아래에, 넓게 벌리면(48rem부터) 격자 옆에 넣기 판을 둔다. -->
<div
  bind:this={root}
  class={["@container/pane flex h-full flex-col bg-surface-50-950 text-surface-950-50"]}
>
  <header class={["border-b border-line-structure"]}>
    <div class={["flex h-11 items-stretch ps-(--tabs-w,0px)"]}>
      <label class={["group relative flex min-w-0 flex-1"]}>
        <span class={["sr-only"]}>{t("search.label")}</span>
        <input
          bind:this={searchInput}
          type="search"
          dir="auto"
          aria-keyshortcuts="/"
          class={[
            "peer w-full border-0 bg-transparent ps-3 pe-9 text-base text-ellipsis @max-[24rem]/pane:pe-2 @max-[19.5rem]/pane:text-sm -outline-offset-2 placeholder:text-surface-600-400 focus-visible:outline-2 focus-visible:outline-accent",
          ]}
          placeholder={t("search.label")}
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
            "pointer-events-none absolute end-3 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center border border-surface-400-600 font-sans text-xs text-surface-700-300 peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden @max-[24rem]/pane:hidden",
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
        class={["w-11 shrink-0 border-s border-line-division @max-[19.5rem]/pane:w-9", cell]}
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
          "w-11 shrink-0 border-s border-line-division @max-[19.5rem]/pane:w-9",
          cell,
          "pe-(--handle-w)",
        ]}
        onclick={() => help?.open()}
      >
        <Glyph name="help" />
      </button>
    </div>
    <div class={["flex h-9 items-stretch border-t border-line-division"]}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t("set.button", {
          set: favored ? t("set.favorites") : everywhere ? t("set.all") : titleOf(home),
        })}
        title={t("sets.title")}
        class={[
          "btn min-w-0 flex-1 justify-start gap-1.5 rounded-none px-3 py-0 text-xs hover:bg-accent-hover hover:filter-none!",
          focus,
        ]}
        onclick={openSets}
      >
        {#if favored}<Glyph name="starred" size="size-4" />{/if}
        <span class={["truncate"]}>
          {favored
            ? t("set.favoritesCount", { count: favorites.length })
            : everywhere
              ? t("set.allCount", { count: sets.length })
              : titleOf(home)}
        </span>
        <span class={["ms-auto text-surface-700-300"]}><Glyph name="chevron" size="size-4" /></span>
      </button>
      <Choices
        label={t("columns.label")}
        name="columns"
        items={columnChoices.map((count) => ({
          value: count,
          label: t("columns.choice", { count }),
        }))}
        value={columns}
        onChoose={onColumns}
        class="flex"
        cell="w-8 flex-none border-s border-line-division text-surface-600-400 @max-[19.5rem]/pane:w-7"
      >
        {#snippet face(item)}
          <span aria-hidden="true" class={["flex h-3 w-4 gap-px"]}>
            {#each { length: item.value }, bar (bar)}
              <span class={["flex-1 bg-current"]}></span>
            {/each}
          </span>
        {/snippet}
      </Choices>
    </div>
  </header>

  <div class={["flex min-h-0 flex-1 flex-col @3xl/pane:flex-row"]}>
    <!-- 작업창이 낮아도 아이콘 한 줄 넘게 보이게 높이를 남긴다. 모자란 만큼은 넣기 판이 안에서 스크롤한다. -->
    <main class={["min-h-[min(9rem,40%)] min-w-0 flex-1 overflow-y-auto [scrollbar-width:none]"]}>
      {#if catalog && nothingHere}
        {const [before, after] = $derived(
          tSplit("elsewhere.nothing", "query", { set: titleOf(home) }),
        )}
        <section aria-label={t("elsewhere.label")} class={["flex flex-col"]}>
          <p class={["px-3 pt-8 pb-2 text-center text-sm"]}>
            {before}<strong>{t("elsewhere.quote", { text: query.trim() })}</strong>{after}
          </p>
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
                  class={["h-11 font-semibold", row]}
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
                      class={["h-11", row]}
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
            bare={(key) => flagOf(key) !== null}
            label={crossLabel}
            {marked}
            {onMark}
            {onReorder}
          />
        {/if}
      {:else if everywhere}
        {#if !searchIndex}
          <p class={["px-3 py-10 text-center text-sm text-surface-700-300"]}>
            {t("loading.index")}
          </p>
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
            bare={(key) => flagOf(key) !== null}
            label={crossLabel}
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
          previewUrl={(name) =>
            splitKey(name) ? crossPreview(name) : home.svgUrl(name, homeValues ?? values)}
          {onSelect}
          {onPick}
          {onMore}
          fixedColor={(name) => (setOf(name)?.owner ?? home).fixedColor ?? false}
          bare={(name) => flagOf(name) !== null}
          label={cellLabel}
          {marked}
          {onMark}
          starred={isStarred}
        />
        {#if fewHere}
          <button
            type="button"
            class={["h-11 border-y border-line-division text-sm font-semibold", row]}
            onclick={() => onSetChange("*")}
          >
            {t("elsewhere.all")}
          </button>
        {/if}
      {:else if failure}
        <div role="alert" class={["flex flex-col gap-2 p-3 text-sm"]}>
          <p class={["font-semibold"]}>{t("failure.catalog")}</p>
          <p class={["text-xs break-all text-surface-700-300"]}>{failure}</p>
          <button type="button" class={["mt-2 h-10", primary]} onclick={onRetry}>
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
      name={selected && panelName(selected)}
      detail={selected ? panelDetail(selected) : ""}
      {preview}
      {look}
      options={panelOptions}
      {values}
      {onOption}
      {canInsert}
      {busy}
      {error}
      {copied}
      {onLook}
      {onInsert}
      {onCopy}
      fixedColor={set.fixedColor ?? false}
      backdrop={shapes ? shapeRow : backdrop}
      settings={settingOptions.length > 0 ? lookSettings : undefined}
      sized
      count={Math.max(1, marked.length)}
      starred={selected && onStar ? isStarred(selected) : undefined}
      {onStar}
      {recentColors}
      {themeColors}
      {onCopyImage}
      {slideBar}
    />
  </div>
</div>

<PaneDialog bind:this={help} title={t("help.title")}>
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
  <button type="button" class={["h-9 font-semibold", row]} onclick={openSuggest}>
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
</PaneDialog>

<PaneDialog bind:this={historyBox} title={t("history.title")}>
  {#snippet tools()}
    {#if recent.length > 0}
      <button
        type="button"
        class={["w-auto border-s border-line-division px-3 text-xs", cell]}
        onclick={() => onClearRecent?.()}
      >
        {t("history.clear")}
      </button>
    {/if}
  {/snippet}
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
      bare={(key) => flagOf(key) !== null}
      label={crossLabel}
    />
  {/if}
</PaneDialog>

<PaneDialog bind:this={setsBox} title={t("sets.title")} tall>
  <SetPicker
    {sets}
    current={favored ? favoriteSets : everywhere ? "*" : home.id}
    favoriteCount={onStar ? favorites.length : undefined}
    {samples}
    filter={setFilter}
    onFilter={(filter) => (setFilter = filter)}
    onChoose={(id, chosen) => {
      onSetChange(id, chosen);
      setsBox?.close();
    }}
  />
</PaneDialog>

<PaneDialog bind:this={suggestBox} title={t("suggest.title")} onclose={() => (suggesting = false)}>
  {#if suggesting}{@render suggest?.()}{/if}
</PaneDialog>
