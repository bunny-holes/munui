<!-- @component 작업창 배선: 세트 목록과 고른 아이콘의 SVG를 받아 IconPicker에 잇고, 넣기와 복사를 PowerPoint에 맡긴다. 여러 개 골랐으면 차례로 넣고, 즐겨찾기와 최근 쓴 색을 이 기기에 남긴다. 목록만 기다려 그리고, 아이콘 그림은 화면을 붙잡지 않고 오는 대로 따라온다. 검색어로 "AI로 그리기"(AiSketch)를 하면 그린 안도 세트 아이콘처럼 고르고 넣으며, 넣거나 복사한 것은 내 AI 아이콘(MyAiIcons)에 남는다. -->
<script lang="ts">
  import { aiSketchSize, base64Of, pngOfBase64 } from "#lib/entities/ai-set/index.js";
  import {
    composeSvg,
    defaultValues,
    fetchDrawings,
    fetchIndex,
    fetchLocalCatalog,
    iconifySpecs,
    fetchSamples,
    iconSets,
    svgDataUrl,
  } from "#lib/entities/icon-set/index.js";
  import { locale, t } from "#lib/shared/i18n/index.js";
  import AiSketchPanel from "./AiSketchPanel.view.svelte";
  import AiSketchTile from "./AiSketchTile.view.svelte";
  import { AiSketch } from "./ai-sketch.svelte.js";
  import IconPicker from "./IconPicker.view.svelte";
  import { MyAiIcons } from "./my-ai-icons.svelte.js";
  import SuggestBox from "./SuggestBox.container.svelte";
  import { IconPickerState } from "./icon-picker.svelte.js";
  import { OfficeHost } from "./office-host.svelte.js";
  import { RecentIcons } from "./recent-icons.svelte.js";
  import { FavoriteIcons } from "./favorite-icons.svelte.js";
  import { RecentColors } from "./recent-colors.svelte.js";

  type Props = {
    /** "AI로 그리기"를 둘지. 소개 페이지의 체험 작업창에서는 두지 않는다. */
    ai?: boolean;
  };
  let { ai = true }: Props = $props();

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

  // ---- AI로 그리기 ----
  const sketch = new AiSketch();
  const mine = new MyAiIcons();
  $effect(() => {
    if (ai) void sketch.refreshQuota();
  });
  /** 고른 AI 그림: 찾기의 AI 안이나 내 AI 아이콘. 고르면 세트 아이콘 고르기는 비운다. */
  let aiPick = $state<{ from: "sketch"; index: number } | { from: "mine"; id: string } | null>(
    null,
  );

  /** 컬러 안의 PNG 주소. 안이 바뀌면 놓는다. */
  const pictureUrls = new Map<Blob, string>();
  $effect(() => {
    const live = new Set(
      sketch.cells.flatMap((cell) => (cell.state === "ready" && cell.png ? [cell.png] : [])),
    );
    for (const [png, url] of pictureUrls)
      if (!live.has(png)) {
        URL.revokeObjectURL(url);
        pictureUrls.delete(png);
      }
  });
  function pictureUrl(png: Blob): string {
    let url = pictureUrls.get(png);
    if (!url) {
      url = URL.createObjectURL(png);
      pictureUrls.set(png, url);
    }
    return url;
  }
  function sketchUrl(index: number): string {
    const cell = sketch.cells[index];
    if (cell?.state !== "ready") return "";
    return cell.svg ? svgDataUrl(cell.svg) : pictureUrl(cell.png!);
  }

  /** 고른 AI 그림. 단색은 SVG 글, 컬러는 PNG(Blob과 보일 주소)다. */
  const aiChosen = $derived.by(() => {
    const pick = aiPick;
    if (!pick) return null;
    if (pick.from === "sketch") {
      const cell = sketch.cells[pick.index];
      if (cell?.state !== "ready") return null;
      return {
        name: sketch.query,
        style: sketch.drawnStyle,
        svg: cell.svg,
        png: cell.png,
        url: cell.png ? pictureUrl(cell.png) : null,
      };
    }
    const icon = mine.items.find((item) => item.id === pick.id);
    if (!icon) return null;
    return {
      name: icon.name,
      style: icon.style,
      svg: icon.svg,
      png: icon.png ? pngOfBase64(icon.png.slice(icon.png.indexOf(",") + 1)) : null,
      url: icon.png,
    };
  });
  /** 고른 단색 AI 그림에 지금 색과 배경을 입힌 SVG. */
  const aiComposed = $derived(aiChosen?.svg ? composeSvg(aiChosen.svg, picker.look) : null);

  function pickSketch(index: number): void {
    sketch.select(index);
    if (sketch.selected !== index) return;
    aiPick = { from: "sketch", index };
    picker.selected = null;
  }
  /** 검색어로 그린다. 판에서 다시 그리면 판의 검색어와 지금 갈래로 그린다. */
  function drawAi(query = picker.query): void {
    if (aiPick?.from === "sketch") aiPick = null;
    void sketch.draw(query);
  }
  function closeAi(): void {
    if (aiPick?.from === "sketch") aiPick = null;
    sketch.close();
  }
  /** 넣거나 복사한 AI 그림을 내 AI 아이콘에 남긴다. */
  async function rememberAi(): Promise<void> {
    const chosen = aiChosen;
    if (!chosen || office.error) return;
    const png = chosen.png ? `data:image/png;base64,${await base64Of(chosen.png)}` : null;
    mine.add({ name: chosen.name, style: chosen.style, svg: chosen.svg, png });
  }
  async function insertAi(): Promise<void> {
    const chosen = aiChosen;
    if (office.busy || !chosen) return;
    if (aiComposed) await office.insert(aiComposed);
    else if (chosen.png) await office.insertPng(await base64Of(chosen.png), picker.look.size);
    if (aiComposed && !office.error) colors.add(picker.look.color);
    await rememberAi();
  }
  async function copyAi(): Promise<void> {
    const chosen = aiChosen;
    if (!chosen) return;
    if (aiComposed) await office.copy(aiComposed);
    else if (chosen.png) await office.copyPng(chosen.png);
    await rememberAi();
  }
  /** 두 번 누른 안을 바로 넣는다. PowerPoint 밖이면 복사한다. */
  async function pickSketchNow(index: number): Promise<void> {
    pickSketch(index);
    if (!aiChosen) return;
    if (office.canInsert) await insertAi();
    else await copyAi();
  }
  function selectIcon(name: string): void {
    aiPick = null;
    picker.select(name);
    if (picker.scope === "favorites") favoriteValues();
  }
  function markIcons(names: string[], primary: string | null): void {
    aiPick = null;
    picker.mark(names, primary);
    if (picker.scope === "favorites") favoriteValues();
  }
  /** Esc: 세트 아이콘과 AI 그림 고르기를 모두 푼다. */
  function clearPick(): void {
    aiPick = null;
    picker.clear();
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
  const preview = $derived(
    aiChosen
      ? aiComposed
        ? svgDataUrl(aiComposed)
        : aiChosen.url
      : shown && shown.name === picker.selected
        ? svgDataUrl(shown.svg)
        : null,
  );

  /** 누르는 순간의 모양으로 SVG를 만든다. 받지 못하면 까닭을 알린다. */
  async function current(): Promise<string | null> {
    const svg = await picker.composed();
    if (!svg) office.error = t("error.drawing");
    return svg;
  }

  async function insert(): Promise<void> {
    if (aiChosen) return insertAi();
    if (office.busy) return;
    if (picker.marked.length > 1) return insertMany();
    const svg = await current();
    if (!svg) return;
    await office.insert(svg);
    remember();
  }

  /**
   * 여러 개 고른 아이콘을 고른 차례대로 넣는다. 모양(색, 배경, 크기)은 누른 순간의 것 하나라 모두 같은 크기로
   * 들어간다. 그림을 받지 못한 칸은 건너뛰고 끝에 알린다. 하나라도 넣지 못하면 거기서 멈춘다.
   */
  async function insertMany(): Promise<void> {
    const made = await picker.composedAll((setId, name) => favorites.find(setId, name)?.values);
    let missing = 0;
    for (const icon of made) {
      if (!icon.svg) {
        missing += 1;
        continue;
      }
      await office.insert(icon.svg);
      if (office.error) return;
      recent.add({ setId: icon.setId, name: icon.name, values: icon.values });
    }
    if (made.length > missing) colors.add(picker.look.color);
    if (missing > 0) office.error = t("error.drawing");
  }

  async function copy(): Promise<void> {
    if (aiChosen) return copyAi();
    const svg = await current();
    if (!svg) return;
    await office.copy(svg);
    remember();
  }

  /** 두 번 누른 아이콘을 지금 모양으로 바로 넣는다. PowerPoint 밖이면 복사한다. */
  async function pick(name: string): Promise<void> {
    selectIcon(name);
    if (office.canInsert) await insert();
    else await copy();
  }

  // 찾기 목록, 견본, 조각 수는 shared에 넣지 않고 따로 넘긴다. shared에 넣으면 하나만 바뀌어도 모든 값이 바뀐 것으로
  // 보여, 조각을 받을 때마다 전체 세트 검색(5만여 개)이 다시 돈다.
  const shared = $derived({
    sets: iconSets,
    set: picker.set,
    query: picker.query,
    values: picker.values,
    look: picker.look,
    selected: picker.selected,
    limit: picker.limit,
    columns: picker.columns,
    // 컬러 AI 그림(PNG)은 PowerPoint에서만 넣는다.
    canInsert:
      office.canInsert && (!aiChosen || aiComposed !== null || office.state === "powerpoint"),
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
      aiPick = null;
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
    onClear: clearPick,
    favorites: favorites.items,
    onStar: star,
    recentColors: colors.items,
    onMore: picker.more,
    onColumns: picker.setColumns,
    preview,
    onInsert: insert,
    onCopy: copy,
    suggest,
    aiTile: ai ? aiTile : undefined,
    aiPanel: ai && sketch.open ? aiPanel : undefined,
    aiPicked: aiChosen ? { name: aiChosen.name, fixedColor: aiChosen.style === "color" } : null,
    myAi: mine.items.map((item) => ({
      key: item.id,
      name: item.name,
      url: item.svg ? svgDataUrl(item.svg) : (item.png ?? ""),
      fixedColor: item.style === "color",
    })),
    onRestoreAi: (id: string) => {
      aiPick = { from: "mine", id };
      picker.selected = null;
    },
    onClearAi: () => {
      if (aiPick?.from === "mine") aiPick = null;
      mine.clear();
    },
  });
</script>

{#snippet suggest()}
  <SuggestBox />
{/snippet}

{#snippet aiTile(big: boolean)}
  <AiSketchTile
    query={picker.query}
    {big}
    quota={sketch.quota}
    cost={sketch.cost}
    count={aiSketchSize}
    enabled={sketch.canDraw}
    onDraw={() => drawAi()}
  />
{/snippet}

{#snippet aiPanel()}
  <AiSketchPanel
    query={sketch.query}
    style={sketch.style}
    drawnStyle={sketch.drawnStyle}
    cells={sketch.cells}
    busy={sketch.busy}
    error={sketch.error}
    quota={sketch.quota}
    cost={sketch.cost}
    canDraw={sketch.canDraw && sketch.query !== ""}
    selected={aiPick?.from === "sketch" ? aiPick.index : null}
    cellUrl={sketchUrl}
    onStyle={(style) => (sketch.style = style)}
    onDraw={() => drawAi(sketch.query)}
    onClose={closeAi}
    onSelect={pickSketch}
    onPick={pickSketchNow}
  />
{/snippet}

<svelte:boundary>
  {const catalog = $derived(await fetchLocalCatalog(picker.setId, locale.wanted))}
  <IconPicker
    {...shared}
    {samples}
    {searchIndex}
    {drawn}
    {catalog}
    failure={null}
    onRetry={() => {}}
  />

  {#snippet pending()}
    <IconPicker
      {...shared}
      {samples}
      {searchIndex}
      {drawn}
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
      {drawn}
      catalog={undefined}
      failure={String(error)}
      onRetry={reset}
    />
  {/snippet}
</svelte:boundary>
