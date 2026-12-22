<!-- @component 설명 그림과 예시 슬라이드에 쓰는 아이콘 하나. 이름을 적으면 Material Symbols이고, 다른 세트는 저장해 둔 그림의 주소(src)를 받는다. 둘레의 글자색(currentColor)으로 칠한다. 뜻은 곁의 글이 말한다. -->
<script lang="ts">
  import { defaultValues, iconSets } from "#lib/entities/icon-set/index.js";

  type Props = { size?: string } & (
    | { name: string; fill?: boolean; weight?: number; src?: never }
    | { src: string; name?: never; fill?: never; weight?: never }
  );
  let { name, src, size = "size-8", fill = false, weight = 400 }: Props = $props();

  const set = iconSets.find((item) => item.id === "material-symbols")!;
  const url = $derived(name ? set.svgUrl(name, { ...defaultValues(set), fill, weight }) : src);
</script>

<span
  aria-hidden="true"
  class={["inline-block shrink-0 bg-current", size]}
  style:mask={`url("${url}") center / contain no-repeat`}
></span>
