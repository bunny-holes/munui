<!-- @component 세트 고르기 대화 상자의 속. 맨 위에 즐겨찾기(가상 세트)를 두고, 디자인(선, 면, 두 톤, 컬러, 로고)을 심볼로 거르고, 세트마다 같은 뜻의 견본(집, 검색, 별, 하트, 설정, 사람)을 그 디자인으로 나란히 그려 견주게 한다. 거른 디자인으로 세트를 고르면 그 디자인 값으로 시작한다. -->
<script lang="ts">
  import type {
    DesignLook,
    IconSetDefinition,
    OptionValues,
    SetSamples,
  } from "#lib/entities/icon-set/index.js";
  import { defaultValues } from "#lib/entities/icon-set/index.js";
  import { formatNumber, t, tOr, type MessageKey } from "#lib/shared/i18n/index.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";
  import { favoriteSets } from "./icon-picker.svelte.js";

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
    /** 즐겨찾기에 든 아이콘 수. undefined면 즐겨찾기를 두지 않는다. */
    favoriteCount?: number;
  };

  let { sets, current, samples, filter, onFilter, onChoose, favoriteCount }: Props = $props();

  const filters: { value: Filter; label: MessageKey; glyph: GlyphName }[] = [
    { value: "all", label: "look.all", glyph: "grid" },
    { value: "line", label: "look.line", glyph: "look-line" },
    { value: "fill", label: "look.fill", glyph: "look-fill" },
    { value: "duotone", label: "look.duotone", glyph: "look-duotone" },
    { value: "color", label: "look.color", glyph: "look-color" },
    { value: "brand", label: "look.brand", glyph: "look-brand" },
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
  aria-label={t("sets.design")}
  class={["grid grid-cols-6 border-b border-surface-950-50"]}
>
  {#each filters as choice (choice.value)}
    <label
      title={t(choice.label)}
      class={[
        "relative flex h-9 cursor-pointer items-center justify-center border-s border-surface-200-800 first:border-s-0 -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-surface-500",
        choice.value === filter
          ? "bg-surface-950-50 text-surface-50-950"
          : "hover:bg-surface-100-900",
      ]}
    >
      <input
        type="radio"
        name="set-look"
        aria-label={t(choice.label)}
        class={["sr-only"]}
        value={choice.value}
        checked={choice.value === filter}
        onchange={() => onFilter(choice.value)}
      />
      <Glyph name={choice.glyph} />
    </label>
  {/each}
</div>
<ul aria-label={t("sets.list")} class={["divide-y divide-surface-200-800"]}>
  {#if filter === "all" && favoriteCount !== undefined}
    <li>
      <button
        type="button"
        aria-current={current === favoriteSets ? "true" : undefined}
        class={[
          "flex h-11 w-full items-center gap-2 px-3 text-start -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
          current === favoriteSets &&
            "bg-surface-100-900 shadow-[inset_3px_0_0] shadow-surface-950-50",
        ]}
        onclick={() => onChoose(favoriteSets, {})}
      >
        <Glyph name="starred" size="size-4" />
        <span class={["flex-1 truncate text-sm font-semibold"]}>{t("set.favorites")}</span>
        <span class={["shrink-0 text-xs text-surface-700-300 tabular-nums"]}>
          {#if current === favoriteSets}<span class={["me-1.5"]}>{t("sets.current")}</span>{/if}{t(
            "count",
            { count: formatNumber(favoriteCount) },
          )}
        </span>
      </button>
    </li>
  {/if}
  {#if filter === "all"}
    <li>
      <button
        type="button"
        aria-current={current === "*" ? "true" : undefined}
        class={[
          "flex w-full flex-col gap-1 px-3 py-2.5 text-start -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
          current === "*" && "bg-surface-100-900 shadow-[inset_3px_0_0] shadow-surface-950-50",
        ]}
        onclick={() => onChoose("*", {})}
      >
        <span class={["flex w-full items-baseline justify-between gap-2"]}>
          <span class={["truncate text-sm font-semibold"]}>{t("set.all")}</span>
          <span class={["shrink-0 text-xs text-surface-700-300 tabular-nums"]}>
            {#if current === "*"}<span class={["me-1.5"]}>{t("sets.current")}</span>{/if}{samples
              ? t("count", {
                  count: formatNumber(
                    Object.values(samples).reduce((sum, sample) => sum + sample.count, 0),
                  ),
                })
              : ""}
          </span>
        </span>
        <span class={["text-xs text-surface-700-300"]}
          >{t("sets.allBody", { count: sets.length })}</span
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
          "flex w-full flex-col gap-2 px-3 py-2.5 text-start -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500",
          set.id === current && "bg-surface-100-900 shadow-[inset_3px_0_0] shadow-surface-950-50",
        ]}
        onclick={() => onChoose(set.id, filter === "all" ? {} : values)}
      >
        <span class={["flex w-full items-baseline justify-between gap-2"]}>
          <span class={["truncate text-sm font-semibold"]}
            >{tOr(`setTitle.${set.id}`, set.title)}</span
          >
          <span class={["shrink-0 text-xs text-surface-700-300 tabular-nums"]}>
            {#if set.id === current}<span class={["me-1.5"]}>{t("sets.current")}</span>{/if}{sample
              ? t("count", { count: formatNumber(sample.count) })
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
