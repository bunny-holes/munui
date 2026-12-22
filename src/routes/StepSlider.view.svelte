<!-- @component 단계 중 하나를 고르는 셀렉트 슬라이더. 기본 range에 단계마다 짧은 눈금을 긋고, 지금 단계의 이름을 오른쪽에 보인다. 화면 낭독기도 같은 이름을 읽는다. 심볼을 주면 이름표 글 대신 심볼을 보이고 글은 툴팁과 화면 낭독기에만 둔다. -->
<script lang="ts">
  import type { ChoiceOption, OptionChoice } from "#lib/entities/icon-set/index.js";
  import { tOr } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";

  type Props = {
    option: ChoiceOption;
    value: OptionChoice["value"] | undefined;
    onChange: (value: OptionChoice["value"]) => void;
    /** 이름표 대신 보일 심볼. */
    glyph?: GlyphName;
  };

  let { option, value, onChange, glyph }: Props = $props();
  const label = $derived(tOr(`option.${option.key}`, option.label));

  const choices = $derived(option.choices);
  const index = $derived(
    Math.max(
      0,
      choices.findIndex((choice) => choice.value === (value ?? option.default)),
    ),
  );
  const gaps = $derived(Math.max(1, choices.length - 1));
  const current = $derived(choices[index].label);
</script>

<label class={["flex items-center gap-3 bg-surface-50-950 px-3"]} title={glyph ? label : undefined}>
  {#if glyph}
    <span class={["flex"]}><Glyph name={glyph} /><span class={["sr-only"]}>{label}</span></span>
  {:else}
    <span class={["text-xs whitespace-nowrap"]}>{label}</span>
  {/if}
  <span class={["relative flex min-w-0 flex-1 items-center"]}>
    <!-- 눈금은 손잡이 가운데가 서는 자리에 긋는다: 양 끝에서 손잡이 폭의 절반만큼 들어간다. -->
    <span
      aria-hidden="true"
      class={["pointer-events-none absolute inset-x-[2.5px] flex justify-between"]}
    >
      {#each choices as choice (choice.value)}
        <span class={["h-2.5 w-px bg-surface-500 dark:bg-surface-400"]}></span>
      {/each}
    </span>
    <input
      type="range"
      min="0"
      max={choices.length - 1}
      step="1"
      value={index}
      aria-valuetext={current}
      class={["relative step-slider w-full"]}
      style:--step-ratio={index / gaps}
      oninput={(event) => onChange(choices[Number(event.currentTarget.value)].value)}
    />
  </span>
  <span
    aria-hidden="true"
    class={[
      "w-14 text-end text-xs leading-tight tabular-nums @min-[17.5rem]:w-22 @min-[17.5rem]:whitespace-nowrap",
    ]}
  >
    {current}
  </span>
</label>
