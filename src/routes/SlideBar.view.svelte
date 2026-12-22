<!-- @component 슬라이드에서 고른 그림에 할 일 한 줄: 바꾸기, 모양 입히기처럼 넣은 뒤의 손질이다. 슬라이드에서 맞는 것을 골랐을 때만 넣기 판 위에 나타나, 평소에는 자리를 쓰지 않는다. -->
<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";

  type Props = {
    /** 슬라이드에서 고른 것의 수. */
    count: number;
    actions: {
      glyph: GlyphName;
      label: string;
      /** 툴팁에 보일 자세한 뜻. */
      hint: string;
      run: () => void;
      disabled: boolean;
    }[];
  };

  let { count, actions }: Props = $props();
</script>

<div
  role="group"
  aria-label={t("slide.picked", { count })}
  class={[
    "flex h-9 items-stretch divide-x divide-line-division border-b border-line-division bg-accent-low text-xs",
  ]}
>
  <span
    title={t("slide.picked", { count })}
    class={["flex w-10 shrink-0 items-center justify-center gap-0.5 tabular-nums"]}
  >
    <Glyph name="slide" size="size-4" />{count > 1 ? count : ""}
  </span>
  {#each actions as action (action.glyph)}
    <button
      type="button"
      title={action.hint}
      disabled={action.disabled}
      class={[
        "flex min-w-0 flex-1 items-center justify-center gap-1.5 -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent disabled:text-surface-500 disabled:opacity-100",
      ]}
      onclick={action.run}
    >
      <Glyph name={action.glyph} size="size-4" />
      <span class={["truncate"]}>{action.label}</span>
    </button>
  {/each}
</div>
