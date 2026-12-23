<!-- @component 작업창 배선: 세트 목록과 고른 아이콘의 SVG를 받아 IconPicker에 잇고, 넣기와 복사를 PowerPoint에 맡긴다. 여러 개 골랐으면 차례로 넣고, 즐겨찾기와 최근 쓴 색을 이 기기에 남긴다. 목록만 기다려 그리고, 아이콘 그림은 화면을 붙잡지 않고 오는 대로 따라온다. -->
<script lang="ts">
  import {
    composeSvg,
    crossKey,
    defaultValues,
    fetchDrawings,
    fetchIndex,
    fetchLocalCatalog,
    iconifySpecs,
    fetchSamples,
    fetchSvg,
    flagSet,
    growthOf,
    iconSets,
    lookOn,
    pngOfSvg,
    svgBox,
    svgDataUrl,
    withBackground,
    type BackgroundShape,
  } from "#lib/entities/icon-set/index.js";
  import { flagName, flagsNamed } from "#lib/entities/flag/index.js";
  import { locale, t } from "#lib/shared/i18n/index.js";
  import { readerFor, readingOf, type Reader } from "#lib/shared/meaning/index.js";
  import IconPicker from "./IconPicker.view.svelte";
  import SlideBar from "./SlideBar.view.svelte";
  import SuggestBox from "./SuggestBox.container.svelte";
  import { IconPickerState } from "./icon-picker.svelte.js";
  import { OfficeHost } from "./office-host.svelte.js";
  import { FavoriteIcons, RecentColors, RecentIcons } from "./saved-lists.svelte.js";
  import { arrange, aroundCenter, fitInside } from "./slide-layout.js";
  import { slideLink, type IconTag, type PickedShape } from "./slide-link.svelte.js";

  const picker = new IconPickerState(iconSets, defaultValues);
  /** 넣거나 복사한 아이콘의 기록. */
  const recent = new RecentIcons();
  /** 별을 누른 아이콘. */
  const favorites = new FavoriteIcons();
  /** 넣거나 복사할 때 쓴 색. */
  const colors = new RecentColors();
  /** 넣기나 복사가 된 아이콘을 그때의 세트 값과 함께 기록에 남기고, 쓴 색을 견본에 남긴다. */
  function remember(): void {
    const picked = picker.picked;
    if (!picked || office.error) return;
    recent.add({ ...picked, values: picker.values });
    if (!picker.set.fixedColor) colors.add(picker.look.color);
  }
  /** 즐겨찾기의 칸(`세트/아이콘`)을 다른 칸 앞으로 옮긴다. */
  function reorder(key: string, before: string | null): void {
    const find = (wanted: string | null) =>
      favorites.items.find((item) => crossKey(item.setId, item.name) === wanted);
    const icon = find(key);
    if (icon) favorites.move(icon, find(before) ?? null);
  }
  /** 고른 아이콘의 별을 켜거나 끈다. 넣을 때의 세트 값도 함께 남긴다. */
  function star(): void {
    const picked = picker.picked;
    if (picked) favorites.toggle({ ...picked, values: picker.values });
  }
  /** 즐겨찾기에서 고른 칸은 별을 누를 때의 세트 값으로 그린다. */
  function favoriteValues(): void {
    const picked = picker.picked;
    const saved = picked && favorites.find(picked.setId, picked.name);
    if (saved) picker.values = { ...defaultValues(picker.set), ...saved.values };
  }
  /** 나라 이름을 치면 어느 세트를 보고 있든 격자 맨 앞에 끼우는 국기. */
  const guests = $derived(
    picker.scope === "all" || (picker.scope === "set" && picker.setId !== flagSet.id)
      ? flagsNamed(picker.query, locale.wanted).map((code) => crossKey(flagSet.id, code))
      : [],
  );

  /** 세트 고르기의 견본. 처음 열 때 받는다. 받지 못하면 견본 자리만 비고 세트는 고를 수 있다. */
  let samples = $state<Awaited<ReturnType<typeof fetchSamples>>>();
  /**
   * 모든 세트의 찾기 목록. 지금 세트에 맞는 아이콘이 없을 때 처음 받는다. 사용자 언어의 검색어를 끼우므로, 언어가
   * 바뀌면(Office 표시 언어가 늦게 오면) 비우고 다시 받는다.
   */
  let searchIndex = $state<Awaited<ReturnType<typeof fetchIndex>>>();
  let indexLanguage = "";
  function loadIndex(): void {
    const language = locale.wanted;
    indexLanguage = language;
    fetchIndex(language).then(
      (loaded) => {
        if (language === locale.wanted) searchIndex = loaded;
      },
      () => {},
    );
  }
  $effect(() => {
    if (searchIndex && locale.wanted !== indexLanguage) {
      searchIndex = undefined;
      loadIndex();
    }
  });

  /** 검색어를 읽는 뜻 표. 처음 찾을 때 그 말의 언어 것을 받는다. 받기 전에는 아이콘의 검색어로만 찾는다. */
  let reader = $state.raw<Reader | null>(null);
  $effect(() => {
    const { query } = picker;
    const wanted = locale.wanted;
    void readerFor(query, wanted).then((loaded) => {
      if (loaded && query === picker.query) reader = loaded;
    });
  });
  const hint = $derived.by(() => {
    const { query } = picker;
    if (reader && reader.language === readingOf(query, locale.wanted))
      return { english: reader.english(query), known: reader.known };
    // 영어로 친 말은 표가 없어도 그대로 쓴다.
    const english = query.trim().toLowerCase();
    return /^[\x20-\x7e]+$/.test(english) ? { english, known: () => true } : undefined;
  });

  /** 전체 세트 격자의 그림 조각. 받을 때마다 drawn을 올려 격자를 다시 그린다. */
  let drawn = $state(0);
  const withBodies = new Set(iconifySpecs.map((spec) => spec.prefix));
  function loadDrawings(keys: { setId: string; name: string }[]): void {
    fetchDrawings(keys, (setId) => withBodies.has(setId)).then(
      (fresh) => {
        if (fresh > 0) drawn += 1;
      },
      () => {},
    );
  }

  function loadSamples(): void {
    if (samples) return;
    fetchSamples().then(
      (loaded) => (samples = loaded),
      () => {},
    );
  }
  const office = new OfficeHost();

  $effect(() => {
    office.connect();
  });

  function selectIcon(name: string): void {
    picker.select(name);
    if (picker.scope === "favorites") favoriteValues();
  }
  function markIcons(names: string[], primary: string | null): void {
    picker.mark(names, primary);
    if (picker.scope === "favorites") favoriteValues();
  }

  /**
   * 미리보기 그림. 템플릿에서 await하면 그림이 올 때까지 고른 칸, 이름, 굵기까지 화면 전체가 멈춘다(사용성 시험에서
   * 키보드로 고른 뒤 몇 초씩 넣기 단추가 꺼져 있었다). 그래서 따로 받아 두고, 다른 아이콘의 그림은 보이지 않는다.
   */
  let shown = $state<{ name: string; svg: string } | null>(null);
  $effect(() => {
    const name = picker.selected;
    // composed()는 await 앞에서 주소와 모양을 읽으므로, 그 둘이 바뀌면 이 효과가 다시 돈다.
    const job = picker.composed();
    let stale = false;
    void job.then((svg) => {
      if (!stale) shown = name && svg ? { name, svg } : null;
    });
    return () => {
      stale = true;
    };
  });
  const preview = $derived(shown && shown.name === picker.selected ? svgDataUrl(shown.svg) : null);

  /** 고른 아이콘의 원래 그림. 배경 칸마다 이것을 그려 견주게 한다. */
  let raw = $state.raw<{ url: string; svg: string } | null>(null);
  $effect(() => {
    const url = picker.svgUrl;
    if (!url) return;
    let stale = false;
    fetchSvg(url).then(
      (svg) => {
        if (!stale) raw = { url, svg };
      },
      () => {},
    );
    return () => {
      stale = true;
    };
  });
  const faces = $derived.by(() => {
    const { look, set, svgUrl } = picker;
    if (!raw || raw.url !== svgUrl) return undefined;
    const { svg } = raw;
    const face = (background: BackgroundShape) =>
      svgDataUrl(composeSvg(svg, { ...look, ...withBackground(look, background, set.fixedColor) }));
    return {
      none: face("none"),
      square: face("square"),
      rounded: face("rounded"),
      circle: face("circle"),
    };
  });

  /** 누르는 순간의 모양으로 SVG를 만든다. 받지 못하면 까닭을 알린다. */
  async function current(): Promise<string | null> {
    const svg = await picker.composed();
    if (!svg) office.error = t("error.drawing");
    return svg;
  }

  async function insert(): Promise<void> {
    if (office.busy) return;
    if (picker.marked.length > 1) return insertMany();
    const icon = tagNow();
    const svg = await current();
    if (!svg || !icon) return;
    await office.insert(svg, { alt: await altOf(icon), icon });
    remember();
  }

  /** 지금 고른 아이콘과 모양. 넣은 도형에 꼬리표로 단다. */
  function tagNow(): IconTag | null {
    const { picked, values, look } = picker;
    return picked && { ...picked, values: { ...values }, look: { ...lookOn(picker.set, look) } };
  }

  /** 화면 낭독기가 읽을 이름: 사용자 언어의 이름, 없으면 아이콘 이름을 띄어 쓴 것. */
  async function altOf({ setId, name }: { setId: string; name: string }): Promise<string> {
    if (setId === flagSet.id) return t("flag.alt", { name: flagName(name, locale.wanted) });
    const known =
      searchIndex?.[setId]?.find(([other]) => other === name)?.[1][0] ??
      (picker.scope === "set"
        ? (await fetchLocalCatalog(setId, locale.wanted)).icons.find((icon) => icon.name === name)
            ?.terms?.[0]
        : undefined);
    return known ?? name.replaceAll(/[-_]+/g, " ");
  }

  /** 슬라이드에서 고른 것 가운데 무늬가 넣은 아이콘. */
  const placed = $derived(
    slideLink.picked.filter((shape): shape is PickedShape & { icon: IconTag } => !!shape.icon),
  );
  /** 고른 아이콘으로 바꿀 수 있는 것: 무늬 아이콘과 그림. */
  const swappable = $derived(slideLink.picked.filter((shape) => shape.icon ?? shape.picture));

  /** 도형을 새 그림으로 바꾼다. 무늬 아이콘은 배경이 있든 없든 아이콘 크기를 지키고, 다른 그림은 그 자리 안에 맞춘다. 새 도형의 id를 돌려준다. */
  async function replace(shape: PickedShape, svg: string, icon: IconTag): Promise<string | null> {
    const size = svgBox(svg);
    const long = Math.max(shape.width, shape.height);
    const box = shape.icon
      ? aroundCenter(size, (long / growthOf(shape.icon.look)) * growthOf(icon.look), shape)
      : fitInside(size, shape);
    const made = await office.insert(svg, { alt: await altOf(icon), icon, box });
    return made && (await office.removeShape(shape.id)) ? made : null;
  }

  /** 슬라이드에서 고른 그림들을 지금 아이콘으로 바꾼다. 자리와 크기는 그대로다. */
  async function swap(): Promise<void> {
    const targets = swappable;
    const icon = tagNow();
    if (!icon || office.busy) return;
    const svg = await current();
    if (!svg) return;
    const made: string[] = [];
    for (const shape of targets) {
      const id = await replace(shape, svg, icon);
      if (!id) break;
      made.push(id);
    }
    remember();
    await slideLink.select(made);
  }

  const setOf = (id: string) => iconSets.find((set) => set.id === id) ?? iconSets[0];

  /** 슬라이드에서 고른 무늬 아이콘들에 지금 색과 배경을 입힌다. 같은 세트면 굵기와 스타일도 맞춘다. */
  async function restyle(): Promise<void> {
    const targets = placed;
    const { look, values, set } = picker;
    if (office.busy) return;
    await fetchDrawings(
      targets.map((shape) => shape.icon),
      (setId) => withBodies.has(setId),
    ).catch(() => {});
    const made: string[] = [];
    for (const shape of targets) {
      const icon: IconTag = {
        ...shape.icon,
        values: shape.icon.setId === set.id ? { ...values } : shape.icon.values,
        look: { ...lookOn(setOf(shape.icon.setId), look) },
      };
      const svg = await picker.drawn(icon, look);
      if (!svg) office.error = t("error.drawing");
      else {
        const id = await replace(shape, svg, icon);
        if (!id) break;
        made.push(id);
      }
    }
    colors.add(look.color);
    await slideLink.select(made);
  }

  /** 슬라이드에서 고른 무늬 아이콘을 작업창으로 불러와 그 모양에서 이어 고친다. */
  async function recall(): Promise<void> {
    const icon = placed[0]?.icon;
    if (!icon) return;
    await fetchDrawings([icon], (setId) => withBodies.has(setId)).catch(() => {});
    picker.restore(icon.setId, icon.name, icon.values);
    const { color, background, backgroundColor } = icon.look;
    picker.setLook({ color, background, backgroundColor });
  }

  /**
   * 여러 개 고른 아이콘을 고른 차례대로 넣는다. 모양(색, 배경, 크기)은 누른 순간의 것 하나라 모두 같은 크기로
   * 들어간다. 그림을 받지 못한 칸은 건너뛰고 끝에 알린다. 하나라도 넣지 못하면 거기서 멈춘다.
   */
  async function insertMany(): Promise<void> {
    const made = await picker.composedAll((setId, name) => favorites.find(setId, name)?.values);
    const look = picker.look;
    // 한자리에 겹치지 않게 슬라이드 가운데에 줄지어 놓는다.
    const boxes = arrange(
      made.map((icon) => svgBox(icon.svg ?? "")),
      slideLink.slide,
    );
    let missing = 0;
    for (const [at, { svg, ...icon }] of made.entries()) {
      if (!svg) {
        missing += 1;
        continue;
      }
      const tag = { ...icon, look: { ...lookOn(setOf(icon.setId), look) } };
      await office.insert(svg, { alt: await altOf(icon), icon: tag, box: boxes[at] });
      if (office.error) return;
      recent.add({ setId: icon.setId, name: icon.name, values: icon.values });
    }
    if (made.length > missing) colors.add(picker.look.color);
    if (missing > 0) office.error = t("error.drawing");
  }

  async function copy(): Promise<void> {
    const svg = await current();
    if (!svg) return;
    await office.copy(svg);
    remember();
  }

  /** 그림(PNG)으로 복사한다. PowerPoint 밖에서 다른 앱에 바로 붙여 넣는다. */
  async function copyImage(): Promise<void> {
    // 누른 순간에 클립보드를 잡아야 해서, 그리는 중인 그림을 약속으로 넘긴다.
    await office.copyPng(
      picker.composed().then((svg) => {
        if (!svg) throw new Error(t("error.drawing"));
        return pngOfSvg(svg);
      }),
    );
    remember();
  }

  /** 두 번 누른 아이콘을 지금 모양으로 바로 넣는다. PowerPoint 밖이면 그림으로 복사한다. */
  async function pick(name: string): Promise<void> {
    selectIcon(name);
    if (office.canInsert) await insert();
    else await copyImage();
  }

  // 찾기 목록, 견본, 조각 수는 shared에 넣지 않고 따로 넘긴다. shared에 넣으면 하나만 바뀌어도 모든 값이 바뀐 것으로
  // 보여, 조각을 받을 때마다 전체 세트 검색(5만여 개)이 다시 돈다.
  const shared = $derived({
    sets: iconSets,
    set: picker.set,
    home: picker.home,
    homeValues: picker.homeValues,
    guests,
    valuesFor: picker.startOf,
    query: picker.query,
    values: picker.values,
    look: picker.look,
    selected: picker.selected,
    limit: picker.limit,
    columns: picker.columns,
    canInsert: office.canInsert,
    busy: office.busy,
    error: office.error,
    copied: office.copied,
    onSetChange: picker.chooseSet,
    onSetsOpen: loadSamples,
    onNeedIndex: loadIndex,
    scope: picker.scope,
    onNeedDrawings: loadDrawings,
    recent: recent.items,
    onRestore: (icon: { setId: string; name: string; values: typeof picker.values }) => {
      picker.restore(icon.setId, icon.name, icon.values);
    },
    onClearRecent: recent.clear,
    onQuery: picker.search,
    onOption: picker.setOption,
    onLook: picker.setLook,
    onSelect: selectIcon,
    onPick: pick,
    marked: picker.marked,
    onMark: markIcons,
    onClear: picker.clear,
    favorites: favorites.items,
    onStar: star,
    onReorder: reorder,
    themeColors: slideLink.theme,
    onCopyImage: office.state === "outside" ? copyImage : undefined,
    recentColors: colors.items,
    onMore: picker.more,
    onColumns: picker.setColumns,
    preview,
    onInsert: insert,
    onCopy: copy,
    suggest,
    slideBar: swappable.length > 0 ? slideBar : undefined,
  });
</script>

{#snippet slideBar()}
  <SlideBar
    count={swappable.length}
    actions={[
      {
        glyph: "swap",
        label: t("slide.swap"),
        hint: t("slide.swapHint"),
        run: swap,
        disabled: !picker.picked || office.busy,
      },
      {
        glyph: "brush",
        label: t("slide.restyle"),
        hint: t("slide.restyleHint"),
        run: restyle,
        disabled: placed.length === 0 || office.busy,
      },
      {
        glyph: "recall",
        label: t("slide.recall"),
        hint: t("slide.recallHint"),
        run: recall,
        disabled: placed.length !== 1 || office.busy,
      },
    ]}
  />
{/snippet}

{#snippet suggest()}
  <SuggestBox />
{/snippet}

<svelte:boundary>
  {const catalog = $derived(await fetchLocalCatalog(picker.setId, locale.wanted))}
  <IconPicker
    {...shared}
    {samples}
    {searchIndex}
    {hint}
    {drawn}
    {faces}
    {catalog}
    failure={null}
    onRetry={() => {}}
  />

  {#snippet pending()}
    <IconPicker
      {...shared}
      {samples}
      {searchIndex}
      {hint}
      {drawn}
      {faces}
      catalog={undefined}
      failure={null}
      onRetry={() => {}}
    />
  {/snippet}

  {#snippet failed(error, reset)}
    <IconPicker
      {...shared}
      {samples}
      {searchIndex}
      {hint}
      {drawn}
      {faces}
      catalog={undefined}
      failure={String(error)}
      onRetry={reset}
    />
  {/snippet}
</svelte:boundary>
