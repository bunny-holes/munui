<!-- @component 설명 그림에 쓰는 Material Symbols 아이콘 하나. 둘레의 글자색(currentColor)으로 칠한다. 뜻은 곁의 글이 말한다. -->
<script lang="ts">
  import { defaultValues, iconSets } from "#lib/entities/icon-set/index.js";

  type Props = { name: string; size?: string; fill?: boolean; weight?: number };
  let { name, size = "size-8", fill = false, weight = 400 }: Props = $props();

  const set = iconSets.find((item) => item.id === "material-symbols")!;
  const url = $derived(set.svgUrl(name, { ...defaultValues(set), fill, weight }));
</script>

<span
  aria-hidden="true"
  class={["inline-block shrink-0 bg-current", size]}
  style:mask={`url("${url}") center / contain no-repeat`}
></span>
