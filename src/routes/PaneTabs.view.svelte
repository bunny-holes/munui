<!-- @component 작업창 왼쪽 위의 탭. 줄을 따로 쓰지 않고 검색 줄의 앞자리(--tabs-w)에 겹쳐 선다. 글 대신 심볼이고 이름은 툴팁과 화면 낭독기에 둔다. 탭 목록과 고른 탭은 부르는 쪽이 정한다. -->
<script lang="ts" generics="Tab extends string">
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";

  type Props = {
    tabs: readonly { value: Tab; label: MessageKey; glyph: GlyphName }[];
    tab: Tab;
    onTab: (tab: Tab) => void;
  };

  let { tabs, tab, onTab }: Props = $props();
</script>

<div
  role="tablist"
  aria-label={t("tabs.label")}
  class={["absolute start-0 top-0 z-10 flex h-11 w-(--tabs-w,5rem) border-e border-line-division"]}
>
  {#each tabs as item (item.value)}
    <button
      type="button"
      role="tab"
      aria-selected={tab === item.value}
      aria-label={t(item.label)}
      title={t(item.label)}
      class={[
        "flex flex-1 items-center justify-center -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent",
        tab === item.value
          ? "text-surface-950-50 shadow-[inset_0_-3px_0] shadow-surface-950-50"
          : "text-surface-600-400 hover:bg-accent-hover",
      ]}
      onclick={() => onTab(item.value)}
    >
      <Glyph name={item.glyph} />
    </button>
  {/each}
</div>
