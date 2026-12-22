<!-- @component 작업창 맨 위의 탭 줄. 글 대신 심볼이고 이름은 툴팁과 화면 낭독기에 둔다. 탭 목록과 고른 탭은 부르는 쪽이 정한다. -->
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
        tab === item.value
          ? "bg-accent text-on-tone"
          : "text-surface-700-300 hover:bg-accent-hover",
      ]}
      onclick={() => onTab(item.value)}
    >
      <Glyph name={item.glyph} />
    </button>
  {/each}
</div>
