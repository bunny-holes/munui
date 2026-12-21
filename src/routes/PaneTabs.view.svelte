<!-- @component 작업창 맨 위의 두 탭: 찾기(아이콘 세트)와 만들기(AI 세트). -->
<script lang="ts" module>
  export type PaneTab = "find" | "make";
</script>

<script lang="ts">
  type Props = {
    tab: PaneTab;
    onTab: (tab: PaneTab) => void;
  };

  let { tab, onTab }: Props = $props();

  const tabs: { value: PaneTab; label: string }[] = [
    { value: "find", label: "찾기" },
    { value: "make", label: "만들기" },
  ];
</script>

<div
  role="tablist"
  aria-label="작업창"
  class={["flex h-9 shrink-0 border-b border-surface-950-50"]}
>
  {#each tabs as item (item.value)}
    <button
      type="button"
      role="tab"
      aria-selected={tab === item.value}
      class={[
        "flex-1 text-xs font-semibold -outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500",
        tab === item.value
          ? "bg-surface-950-50 text-surface-50-950"
          : "text-surface-700-300 hover:bg-surface-100-900",
      ]}
      onclick={() => onTab(item.value)}
    >
      {item.label}
    </button>
  {/each}
</div>
