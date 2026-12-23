<!-- @component 국기 탭 배선: FlagPicker를 Flags 화면에 잇고, 고른 국기를 모양대로 잘라 PowerPoint에 넣거나 복사한다. 여러 개면 슬라이드 가운데에 줄지어 넣는다. 그림은 우리 정적 파일이라 밖으로 가는 요청이 없다. -->
<script lang="ts">
  import {
    composeFlag,
    flagName,
    flagRegions,
    flagsOf,
    flagUrl,
    frequentFlags,
    searchFlags,
  } from "#lib/entities/flag/index.js";
  import { fetchSvg, pngOfSvg, svgBox, svgDataUrl } from "#lib/entities/icon-set/index.js";
  import { locale, t } from "#lib/shared/i18n/index.js";
  import Flags from "./Flags.view.svelte";
  import SlideBar from "./SlideBar.view.svelte";
  import { FlagPicker } from "./flag-picker.svelte.js";
  import { OfficeHost } from "./office-host.svelte.js";
  import { RecentFlags } from "./saved-lists.svelte.js";
  import { arrange, fitInside } from "./slide-layout.js";
  import { slideLink } from "./slide-link.svelte.js";

  const picker = new FlagPicker();
  const office = new OfficeHost();
  const recent = new RecentFlags();
  /** 맨 앞의 국기는 탭을 열 때 정한다. 넣을 때마다 자리가 바뀌면 누르려던 칸이 달아난다. */
  const frequent = frequentFlags(recent.items);

  $effect(() => {
    office.connect();
  });

  const language = $derived(locale.wanted);
  const searching = $derived(picker.query.trim() !== "");
  /** 격자의 묶음: 찾는 중이면 찾은 것, 대륙을 골랐으면 그 대륙, 아니면 자주 쓰는 것과 모든 대륙. */
  const groups = $derived.by(() => {
    if (searching) return [{ key: "found" as const, codes: searchFlags(picker.query, language) }];
    if (picker.region) return [{ key: picker.region, codes: flagsOf(picker.region, language) }];
    return [
      { key: "popular" as const, codes: frequent },
      ...flagRegions.map((region) => ({ key: region, codes: flagsOf(region, language) })),
    ];
  });

  const draw = async (code: string, look = picker.look): Promise<string> =>
    composeFlag(await fetchSvg(flagUrl(code, look.shape)), look);

  /** 미리보기 그림. 고른 국기나 모양이 바뀌면 다시 만들고, 늦게 온 옛 그림은 버린다. */
  let preview = $state<{ code: string; url: string } | null>(null);
  $effect(() => {
    const code = picker.selected;
    if (!code) return;
    let stale = false;
    draw(code).then(
      (svg) => {
        if (!stale) preview = { code, url: svgDataUrl(svg) };
      },
      () => {},
    );
    return () => {
      stale = true;
    };
  });

  const altOf = (code: string) => t("flag.alt", { name: flagName(code, language) });

  /** 국기를 받아 만든 SVG들. 하나라도 받지 못하면 까닭을 알리고 null이다. */
  async function drawAll(codes: string[]): Promise<string[] | null> {
    office.error = null;
    try {
      return await Promise.all(codes.map((code) => draw(code)));
    } catch {
      office.error = t("flag.failed");
      return null;
    }
  }

  async function insert(codes: string[] = picker.picked): Promise<void> {
    if (codes.length === 0 || office.busy) return;
    const drawn = await drawAll(codes);
    if (!drawn) return;
    const boxes = drawn.length > 1 ? arrange(drawn.map(svgBox), slideLink.slide) : [];
    for (const [at, svg] of drawn.entries()) {
      await office.insert(svg, { alt: altOf(codes[at]), box: boxes[at] });
      if (office.error) return;
      recent.add(codes[at]);
    }
  }

  /** 슬라이드에서 고른 그림. 국기를 하나 골랐으면 자리와 크기를 지켜 바꾼다. */
  const swappable = $derived(slideLink.picked.filter((shape) => shape.icon ?? shape.picture));
  async function swap(): Promise<void> {
    const code = picker.selected;
    const targets = swappable;
    if (!code || office.busy) return;
    const drawn = await drawAll([code]);
    if (!drawn) return;
    const made: string[] = [];
    for (const shape of targets) {
      const box = fitInside(svgBox(drawn[0]), shape);
      const id = await office.insert(drawn[0], { alt: altOf(code), box });
      if (!id || !(await office.removeShape(shape.id))) break;
      made.push(id);
    }
    recent.add(code);
    await slideLink.select(made);
  }

  async function copy(): Promise<void> {
    const code = picker.selected;
    const drawn = code && (await drawAll([code]));
    if (!code || !drawn) return;
    await office.copy(drawn[0]);
    recent.add(code);
  }

  /** 그림(PNG)으로 복사한다. PowerPoint 밖에서 다른 앱에 바로 붙여 넣는다. */
  async function copyImage(code = picker.selected): Promise<void> {
    if (!code) return;
    // 누른 순간에 클립보드를 잡아야 해서, 그리는 중인 그림을 약속으로 넘긴다.
    await office.copyPng(draw(code).then((svg) => pngOfSvg(svg)));
    recent.add(code);
  }

  async function pick(code: string): Promise<void> {
    picker.choose(code);
    await (office.canInsert ? insert([code]) : copyImage(code));
  }
</script>

{#snippet slideBar()}
  <SlideBar
    count={swappable.length}
    actions={[
      {
        glyph: "swap",
        label: t("slide.swap"),
        hint: t("slide.swapHint"),
        run: () => void swap(),
        disabled: picker.picked.length !== 1 || office.busy,
      },
    ]}
  />
{/snippet}

<Flags
  {groups}
  nameOf={(code) => flagName(code, language)}
  query={picker.query}
  region={picker.region}
  look={picker.look}
  picked={picker.picked}
  preview={preview && preview.code === picker.selected ? preview.url : null}
  canInsert={office.canInsert}
  outside={office.state === "outside"}
  busy={office.busy}
  error={office.error}
  copied={office.copied}
  onQuery={picker.search}
  onRegion={picker.setRegion}
  onLook={picker.setLook}
  onChoose={picker.choose}
  onPick={(code) => void pick(code)}
  onClear={picker.clear}
  onInsert={() => void insert()}
  onCopy={() => void copy()}
  onCopyImage={() => void copyImage()}
  slideBar={swappable.length > 0 ? slideBar : undefined}
/>
