<!-- @component 넣는 크기(pt)를 고르는 한 줄. 아이콘과 국기가 같이 쓴다. -->
<script lang="ts">
  import { insertSizes } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import Choices from "./Choices.view.svelte";
  import Glyph from "./Glyph.view.svelte";

  type Props = { name: string; size: number; onSize: (size: number) => void };
  let { name, size, onSize }: Props = $props();
</script>

<div class={["grid h-9 grid-cols-[2.5rem_repeat(4,1fr)] gap-px bg-line-division"]}>
  <span class={["flex items-center justify-center bg-surface-50-950"]}>
    <Glyph name="size" />
  </span>
  <Choices
    label={t("insert.size")}
    {name}
    items={insertSizes.map((step) => ({
      value: step.value,
      label: `${step.label} · ${step.value}pt`,
    }))}
    value={size}
    onChoose={onSize}
    class="col-span-4 grid grid-cols-subgrid gap-px"
    cell="bg-surface-50-950 text-xs text-surface-700-300 tabular-nums has-checked:font-semibold"
  >
    {#snippet face(item)}
      <span aria-hidden="true">{item.value}pt</span>
    {/snippet}
  </Choices>
</div>
