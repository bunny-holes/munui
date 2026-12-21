<!-- @component 만들기 탭 배선: AiMaker 상태(Workers AI 세트)를 AiMaker 화면에 잇고, 넣기와 복사를 PowerPoint에 맡긴다. 단색은 찾기 탭과 같이 색과 배경을 입혀 SVG로, 컬러는 PNG 그림으로 넣는다. -->
<script lang="ts">
  import { onMount } from "svelte";
  import { base64Of } from "#lib/entities/ai-set/index.js";
  import { composeSvg, svgDataUrl, type IconLook } from "#lib/entities/icon-set/index.js";
  import AiMakerView from "./AiMaker.view.svelte";
  import { AiMaker } from "./ai-maker.svelte.js";
  import { defaultLook } from "./icon-picker.svelte.js";
  import { OfficeHost } from "./office-host.svelte.js";

  const maker = new AiMaker();
  const office = new OfficeHost();
  let look = $state<IconLook>({ ...defaultLook });

  onMount(() => {
    office.connect();
    void maker.start();
  });

  /** 빈 칸(아직 그리는 중)에 쓰는 투명한 그림. */
  const blank = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

  /** 컬러 칸의 PNG 주소. 세트를 닫거나 바꾸면 놓는다. */
  const pictureUrls = new Map<Blob, string>();
  $effect(() => {
    const live = new Set(
      maker.cells.flatMap((cell) => (cell.state === "ready" && cell.png ? [cell.png] : [])),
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

  function cellUrl(index: number): string {
    const cell = maker.cells[index];
    if (cell?.state !== "ready") return blank;
    return cell.svg ? svgDataUrl(cell.svg) : pictureUrl(cell.png!);
  }

  const chosen = $derived.by(() => {
    const cell = maker.selected === null ? null : maker.cells[maker.selected];
    return cell?.state === "ready" ? cell : null;
  });
  /** 고른 단색 칸에 지금 색과 배경을 입힌 SVG. */
  const composed = $derived(chosen?.svg ? composeSvg(chosen.svg, look) : null);
  const preview = $derived(
    composed ? svgDataUrl(composed) : chosen?.png ? pictureUrl(chosen.png) : null,
  );

  async function insert(): Promise<void> {
    if (office.busy || !chosen) return;
    if (composed) await office.insert(composed);
    else if (chosen.png) await office.insertPng(await base64Of(chosen.png));
  }

  async function copy(): Promise<void> {
    if (!chosen) return;
    if (composed) await office.copy(composed);
    else if (chosen.png) await office.copyPng(chosen.png);
  }

  /** 두 번 누른 칸을 바로 넣는다. PowerPoint 밖이면 복사한다. */
  async function pick(index: number): Promise<void> {
    maker.select(index);
    if (office.canInsert) await insert();
    else await copy();
  }
</script>

<AiMakerView
  topic={maker.topic}
  names={maker.names}
  style={maker.style}
  quota={maker.quota}
  busy={maker.busy}
  error={maker.error}
  saved={maker.saved}
  current={maker.current}
  cells={maker.cells}
  selected={maker.selected}
  done={maker.done}
  canMake={maker.canMake}
  reported={maker.reported}
  linkCopied={maker.linkCopied}
  redrawing={maker.redrawing}
  canRedraw={maker.canRedraw}
  {cellUrl}
  {look}
  {preview}
  canInsert={office.canInsert && (composed !== null || office.state === "powerpoint")}
  insertBusy={office.busy}
  insertError={office.error}
  copied={office.copied}
  onTopic={(topic) => (maker.topic = topic)}
  onName={maker.setName}
  onStyle={(style) => (maker.style = style)}
  onSuggest={maker.suggest}
  onMake={maker.make}
  onOpen={maker.open}
  onForget={maker.forget}
  onAddShared={maker.addShared}
  onClose={maker.close}
  onSelect={maker.select}
  onPick={pick}
  onRetry={maker.retry}
  onRedraw={maker.redraw}
  onReport={maker.report}
  onCopyLink={() => maker.copyLink(location.origin)}
  onLook={(change) => (look = { ...look, ...change })}
  onInsert={insert}
  onCopy={copy}
/>
