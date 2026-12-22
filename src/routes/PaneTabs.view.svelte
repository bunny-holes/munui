<!-- @component 작업창의 탭과 그 화면(Skeleton Tabs). 탭은 줄을 따로 쓰지 않고 검색 줄의 앞자리(--tabs-w)에 겹쳐 선다. 글 대신 심볼이고 이름은 툴팁과 화면 낭독기에 둔다. 방향 키로도 옮긴다. 탭 목록과 고른 탭, 화면은 부르는 쪽이 정한다. -->
<script lang="ts" generics="Tab extends string">
  import type { Snippet } from "svelte";
  import { Tabs } from "@skeletonlabs/skeleton-svelte";
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";

  type Props = {
    tabs: readonly { value: Tab; label: MessageKey; glyph: GlyphName }[];
    tab: Tab;
    onTab: (tab: Tab) => void;
    /** 탭의 화면. 고르지 않은 화면은 숨기기만 한다. */
    panel?: Snippet<[Tab]>;
  };

  let { tabs, tab, onTab, panel }: Props = $props();
</script>

<Tabs
  value={tab}
  onValueChange={({ value }) => onTab(value as Tab)}
  class="flex h-full min-h-0 flex-col"
>
  <Tabs.List
    aria-label={t("tabs.label")}
    class="absolute start-0 top-0 z-10 m-0 flex h-11 w-(--tabs-w,5rem) undefined border-e border-b-0 p-0 border-line-division"
  >
    {#each tabs as item (item.value)}
      <Tabs.Trigger
        value={item.value}
        aria-label={t(item.label)}
        title={t(item.label)}
        class="flex h-full flex-1 items-center justify-center rounded-none p-0 text-surface-600-400 -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent aria-selected:bg-transparent aria-selected:text-surface-950-50 aria-selected:shadow-[inset_0_-3px_0] aria-selected:shadow-surface-950-50"
      >
        <Glyph name={item.glyph} />
      </Tabs.Trigger>
    {/each}
  </Tabs.List>
  {#each tabs as item (item.value)}
    <Tabs.Content value={item.value} tabindex={-1} class="min-h-0 flex-1 outline-none">
      {@render panel?.(item.value)}
    </Tabs.Content>
  {/each}
</Tabs>
