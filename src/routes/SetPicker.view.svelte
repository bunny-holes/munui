<!-- @component 세트 고르기 대화 상자의 속. 디자인(선, 면, 두 톤, 컬러, 로고)으로 거르고, 세트마다 같은 뜻의 견본(집, 검색, 별, 하트, 설정, 사람)을 그 디자인으로 나란히 그려 견주게 한다. 거른 디자인으로 세트를 고르면 그 디자인 값으로 시작한다. -->
<script lang="ts">
  import type {
    DesignLook,
    IconSetDefinition,
    OptionValues,
    SetSamples,
  } from "#lib/entities/icon-set/index.js";
  import { defaultValues } from "#lib/entities/icon-set/index.js";

  type Filter = DesignLook | "all";

  type Props = {
    sets: readonly IconSetDefinition[];
    current: string;
    /** 받는 중이면 undefined. 견본 없이도 세트는 고를 수 있다. */
    samples: Record<string, SetSamples> | undefined;
    filter: Filter;
    onFilter: (filter: Filter) => void;
    /** 고른 세트와, 거른 디자인이 있으면 그 디자인 값. */
    onChoose: (id: string, values: OptionValues) => void;
  };

  let { sets, current, samples, filter, onFilter, onChoose }: Props = $props();

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "전체" },
    { value: "line", label: "선" },
    { value: "fill", label: "면" },
    { value: "duotone", label: "두 톤" },
    { value: "color", label: "컬러" },
    { value: "brand", label: "로고" },
  ];

  const shown = $derived(
    filter === "all"
      ? sets
      : sets.filter((set) => set.looks.some((entry) => entry.look === filter)),
  );

  /** 거른 디자인으로 그 세트를 그리는 값. 전체면 세트의 기본값이다. */
  function valuesFor(set: IconSetDefinition): OptionValues {
    const look = set.looks.find((entry) => entry.look === filter);
    return { ...defaultValues(set), ...look?.values };
  }
</script>

<div
  role="radiogroup"
  aria-label="디자인"
  class={["grid grid-cols-6 border-b border-surface-950-50"]}
>
  {#each filters as choice (choice.value)}
    <label
      class={[
        "relative flex h-9 items-center justify-center border-l border-surface-200-800 text-xs first:border-l-0 -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-surface-500",
        choice.value === filter
          ? "bg-surface-950-50 font-semibold text-surface-50-950"
          : "hover:bg-surface-100-900",
      ]}
    >
      <input
        type="radio"
        name="set-look"
        class={["sr-only"]}
        value={choice.value}
        checked={choice.value === filter}
        onchange={() => onFilter(choice.value)}
      />
      {choice.label}
    </label>
  {/each}
</div>
<ul aria-label="세트" class={["divide-y divide-surface-200-800"]}>
  {#if filter === "all"}
    <li>
      <button
        type="button"
        aria-current={current === "*" ? "true" : undefined}
        class={[
          "flex w-full flex-col gap-1 px-3 py-2.5 text-left -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
          current === "*" && "bg-surface-100-900 shadow-[inset_3px_0_0] shadow-surface-950-50",
        ]}
        onclick={() => onChoose("*", {})}
      >
        <span class={["flex w-full items-baseline justify-between gap-2"]}>
          <span class={["truncate text-sm font-semibold"]}>전체 세트</span>
          <span class={["shrink-0 text-xs text-surface-700-300 tabular-nums"]}>
            {#if current === "*"}<span class={["mr-1.5"]}>지금</span>{/if}{samples
              ? `${Object.values(samples)
                  .reduce((sum, sample) => sum + sample.count, 0)
                  .toLocaleString("ko")}개`
              : ""}
          </span>
        </span>
        <span class={["text-xs text-surface-700-300"]}
          >{sets.length}개 세트에서 한꺼번에 찾고 세트별 모양을 견줍니다.</span
        >
      </button>
    </li>
  {/if}
  {#each shown as set (set.id)}
    {@const sample = samples?.[set.id]}
    {@const values = valuesFor(set)}
    <li>
      <button
        type="button"
        aria-current={set.id === current ? "true" : undefined}
        class={[
          "flex w-full flex-col gap-2 px-3 py-2.5 text-left -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
          set.id === current && "bg-surface-100-900 shadow-[inset_3px_0_0] shadow-surface-950-50",
        ]}
        onclick={() => onChoose(set.id, filter === "all" ? {} : values)}
      >
        <span class={["flex w-full items-baseline justify-between gap-2"]}>
          <span class={["truncate text-sm font-semibold"]}>{set.title}</span>
          <span class={["shrink-0 text-xs text-surface-700-300 tabular-nums"]}>
            {#if set.id === current}<span class={["mr-1.5"]}>지금</span>{/if}{sample
              ? `${sample.count.toLocaleString("ko")}개`
              : ""}
          </span>
        </span>
        <span aria-hidden="true" class={["grid h-7 w-full grid-cols-6 gap-1"]}>
          {#if sample}
            {#each sample.names as name (name)}
              <img
                src={set.svgUrl(name, values)}
                alt=""
                loading="lazy"
                class={[
                  "size-6 justify-self-center object-contain",
                  set.fixedColor ? "dark:rounded-sm dark:bg-white dark:p-px" : "dark:invert",
                ]}
              />
            {/each}
          {:else}
            {#each { length: 6 }, index (index)}
              <span class={["size-6 justify-self-center rounded-sm bg-surface-100-900"]}></span>
            {/each}
          {/if}
        </span>
      </button>
    </li>
  {/each}
</ul>
