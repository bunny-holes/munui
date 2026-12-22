<!-- @component 소개 페이지 기능 칸의 그림. 글을 읽지 않아도 무엇이 어떻게 되는지 보인다. 앞(왼쪽)과 뒤(오른쪽)를 화살표로 잇는다. 뜻은 곁의 제목과 글이 말하므로 낭독하지 않는다. -->
<script lang="ts" module>
  export type FeatureArtName = "search" | "photos" | "look" | "insert" | "edit" | "fit";
</script>

<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph from "./Glyph.view.svelte";
  import InkIcon from "./InkIcon.view.svelte";

  type Props = { name: FeatureArtName };
  let { name }: Props = $props();

  const navy = "text-[#1f3a8a]";
  /** 슬라이드 종이. 어두운 화면에서도 희다. */
  const paper = "relative rounded-md border border-line-structure bg-white text-[#0f172a]";
</script>

{#snippet arrow()}
  <span class={["shrink-0 text-xl text-surface-600-400"]}>→</span>
{/snippet}
{#snippet picked()}
  <span class={["absolute -inset-1.5 border border-[#2256bb]"]}>
    {#each ["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-bottom-1 -right-1"] as at (at)}
      <span class={["absolute size-2 rounded-full border border-[#2256bb] bg-white", at]}></span>
    {/each}
  </span>
{/snippet}

<div
  aria-hidden="true"
  class={[
    "mb-4 flex h-40 items-center justify-center gap-4 overflow-hidden rounded-lg dots px-4 text-surface-950-50",
  ]}
>
  {#if name === "search"}
    <div class={["flex flex-col items-center gap-3"]}>
      <span
        class={[
          "flex h-9 items-center gap-2 rounded-md border border-line-structure bg-surface-50-950 px-3 text-sm font-semibold",
        ]}
      >
        <Glyph name="search" />{t("samples.saving")}
      </span>
      <span class={["text-xl leading-none text-surface-600-400"]}>↓</span>
      <span class={["flex gap-4"]}>
        {#each ["savings", "money_off", "trending_down", "energy_savings_leaf"] as icon (icon)}
          <InkIcon name={icon} size="size-9" />
        {/each}
      </span>
    </div>
  {:else if name === "photos"}
    <div class={["grid h-28 w-52 grid-cols-3 grid-rows-2 gap-1 overflow-hidden rounded-md"]}>
      <img
        src="/sample-photo.webp"
        alt=""
        loading="lazy"
        class={["col-span-2 row-span-2 size-full object-cover"]}
      />
      <span class={["flex items-center justify-center bg-surface-950-50 text-surface-50-950"]}>
        <InkIcon name="landscape" />
      </span>
      <span class={["flex items-center justify-center bg-surface-50-950"]}>
        <InkIcon name="palette" />
      </span>
    </div>
  {:else if name === "look"}
    <InkIcon name="favorite" size="size-11" weight={200} />
    <InkIcon name="favorite" size="size-11" weight={700} />
    <InkIcon name="favorite" size="size-11" fill />
    <span class={["flex size-14 items-center justify-center rounded-full bg-[#1f3a8a] text-white"]}>
      <InkIcon name="favorite" size="size-8" fill />
    </span>
  {:else if name === "insert"}
    <InkIcon name="rocket_launch" size="size-7" />
    {@render arrow()}
    <span class={[paper, navy, "flex aspect-video h-28 items-center justify-center"]}>
      <InkIcon name="rocket_launch" size="size-24" />
    </span>
  {:else if name === "edit"}
    {#each ["home", "favorite"] as icon, index (icon)}
      {#if index > 0}{@render arrow()}{/if}
      <span class={[paper, navy, "flex h-24 w-28 items-center justify-center"]}>
        <span class={["relative flex"]}>
          <InkIcon name={icon} size="size-12" />
          {@render picked()}
        </span>
      </span>
    {/each}
  {:else}
    {#each [false, true] as filled (filled)}
      {#if filled}{@render arrow()}{/if}
      <span class={[paper, "flex h-24 w-28 items-center justify-center"]}>
        <span class={["relative block h-12 w-20 bg-[#93b4e8]"]}>
          {#if filled}
            <img
              src="/sample-photo.webp"
              alt=""
              loading="lazy"
              class={["absolute inset-0 size-full object-cover"]}
            />
          {/if}
          {@render picked()}
        </span>
      </span>
    {/each}
  {/if}
</div>
