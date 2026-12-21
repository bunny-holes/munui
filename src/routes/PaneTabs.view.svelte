<!-- @component 작업창 맨 위의 두 탭: 찾기(돋보기, 아이콘 세트)와 만들기(AI 별, AI 세트). 글 대신 심볼이고 이름은 툴팁과 화면 낭독기에 둔다. 만들기의 별은 찾기의 "AI로 그리기"와 같은 심볼이다. -->
<script lang="ts" module>
  export type PaneTab = "find" | "make";
</script>

<script lang="ts">
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";

  type Props = {
    tab: PaneTab;
    onTab: (tab: PaneTab) => void;
  };

  let { tab, onTab }: Props = $props();

  /** 찾기는 강조색(쪽빛), 만들기는 AI색(자주)이다. 고른 탭은 그 색 면, 안 고른 만들기 탭은 반짝이만 AI색이다. */
  const tabs: {
    value: PaneTab;
    label: MessageKey;
    glyph: GlyphName;
    active: string;
    idle: string;
  }[] = [
    {
      value: "find",
      label: "tabs.find",
      glyph: "search",
      active: "bg-accent text-on-tone",
      idle: "text-surface-700-300 hover:bg-accent-hover",
    },
    {
      value: "make",
      label: "tabs.make",
      glyph: "spark",
      active: "bg-ai text-on-tone",
      idle: "text-ai hover:bg-ai-hover",
    },
  ];
</script>

<div
  role="tablist"
  aria-label={t("tabs.label")}
  class={["flex h-9 shrink-0 border-b border-line-structure"]}
>
  {#each tabs as item (item.value)}
    <button
      type="button"
      role="tab"
      aria-selected={tab === item.value}
      aria-label={t(item.label)}
      title={t(item.label)}
      class={[
        "flex flex-1 items-center justify-center -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent aria-selected:focus-visible:outline-on-tone",
        tab === item.value ? item.active : item.idle,
      ]}
      onclick={() => onTab(item.value)}
    >
      <Glyph name={item.glyph} />
    </button>
  {/each}
</div>
