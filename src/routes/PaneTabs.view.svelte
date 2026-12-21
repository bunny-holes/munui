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

  const tabs: { value: PaneTab; label: MessageKey; glyph: GlyphName }[] = [
    { value: "find", label: "tabs.find", glyph: "search" },
    { value: "make", label: "tabs.make", glyph: "spark" },
  ];
</script>

<div
  role="tablist"
  aria-label={t("tabs.label")}
  class={["flex h-9 shrink-0 border-b border-surface-950-50"]}
>
  {#each tabs as item (item.value)}
    <button
      type="button"
      role="tab"
      aria-selected={tab === item.value}
      aria-label={t(item.label)}
      title={t(item.label)}
      class={[
        "flex flex-1 items-center justify-center -outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500",
        tab === item.value
          ? "bg-surface-950-50 text-surface-50-950"
          : "text-surface-700-300 hover:bg-surface-100-900",
      ]}
      onclick={() => onTab(item.value)}
    >
      <Glyph name={item.glyph} />
    </button>
  {/each}
</div>
