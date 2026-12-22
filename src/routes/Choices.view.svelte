<!-- @component 여럿 중 하나를 고르는 줄(Skeleton SegmentedControl). 칸은 심볼이나 짧은 글이고, 이름은 툴팁과 화면 낭독기에 둔다. 방향 키로도 옮긴다. -->
<script
  lang="ts"
  generics="Value extends string | number, Item extends { value: Value; label: string; title?: string }"
>
  import type { Snippet } from "svelte";
  import { SegmentedControl } from "@skeletonlabs/skeleton-svelte";

  type Props = {
    label: string;
    name: string;
    items: readonly Item[];
    /** 고른 값. 아무것도 고르지 않은 상태면 null이다. */
    value: Value | null;
    onChoose: (value: Value) => void;
    face: Snippet<[Item]>;
    /** 줄과 칸의 자리와 크기. */
    class?: string;
    cell?: string;
  };
  let { label, name, items, value, onChoose, face, class: place = "", cell = "" }: Props = $props();
</script>

<SegmentedControl
  {name}
  value={value === null ? null : String(value)}
  orientation="horizontal"
  aria-label={label}
  onValueChange={({ value: next }) => {
    const item = items.find((entry) => String(entry.value) === next);
    if (item) onChoose(item.value);
  }}
  class={`flex-row gap-0 ${place}`}
>
  {#each items as item (item.value)}
    <SegmentedControl.Item
      value={String(item.value)}
      title={item.title ?? item.label}
      class={`relative cursor-pointer rounded-none p-0 -outline-offset-2 hover:filter-none! has-checked:bg-accent-low has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent not-has-checked:hover:bg-accent-hover ${cell}`}
    >
      {@render face(item)}
      <!-- 숨긴 입력이 칸을 덮어 어디를 눌러도 바로 고른다. -->
      <SegmentedControl.ItemHiddenInput
        aria-label={item.label}
        class="absolute! inset-0! m-0! size-full! cursor-pointer opacity-0! [clip:auto]!"
      />
    </SegmentedControl.Item>
  {/each}
</SegmentedControl>
