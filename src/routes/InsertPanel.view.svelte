<!-- @component 고른 아이콘의 미리보기와 즐겨찾기 별, 색(스포이드, 최근 쓴 색 견본), 세트가 넣기 판에 꺼낸 값(굵기 같은 것), 넣기와 복사. 자주 손대지 않는 모양 설정(배경, 스타일, 채움, 넣는 크기)은 설정 심볼 뒤로 접는다. 이름표는 심볼이고 뜻은 툴팁에 둔다. 위의 아이콘 격자와 같은 네 칸에 맞춘다. -->
<script lang="ts">
  import type {
    ChoiceOption,
    IconLook,
    OptionValue,
    OptionValues,
  } from "#lib/entities/icon-set/index.js";
  import type { Snippet } from "svelte";
  import { insertSize, insertSizes, svgSize } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import { read, write } from "#lib/shared/storage/index.js";
  import Glyph from "./Glyph.view.svelte";
  import StepSlider from "./StepSlider.view.svelte";

  type Props = {
    name: string | null;
    /** 이름 아래 작은 글: 영어 이름이나 세트 이름. */
    detail?: string;
    /** 색과 배경을 입힌 SVG의 data URL. 아직 받는 중이거나 고르지 않았으면 null. 넣기와 복사는 이것을 기다리지 않는다. */
    preview: string | null;
    look: IconLook;
    /** 세트가 넣기 판에 꺼낸 값. 하나도 없으면 그 줄을 두지 않는다. */
    options: ChoiceOption[];
    values: OptionValues;
    onOption: (key: string, value: OptionValue) => void;
    canInsert: boolean;
    busy: boolean;
    /** 넣기나 복사가 실패한 까닭. 성공은 글로 알리지 않는다. */
    error: string | null;
    /** 방금 복사했으면 true. 복사 아이콘이 체크로 바뀐다. */
    copied: boolean;
    onLook: (change: Partial<IconLook>) => void;
    onInsert: () => void;
    onCopy: () => void;
    /** 그림이 제 색을 지녀(컬러 로고) 색을 바꿀 수 없으면 true. 색 대신 그렇다고 적는다. */
    fixedColor?: boolean;
    /** 설정 심볼 뒤에 접어 두는 모양 설정(배경, 스타일, 채움). */
    settings?: Snippet;
    /** 넣는 크기 단계를 접힌 설정에 둘지. */
    sized?: boolean;
    /** 한 번에 넣을 아이콘 수. 둘 이상이면 넣기 단추에 수를 적는다. */
    count?: number;
    /** 고른 아이콘이 즐겨찾기에 들었는지. undefined면 별을 두지 않는다. */
    starred?: boolean;
    onStar?: () => void;
    /** 최근 쓴 색. 새것부터. */
    recentColors?: string[];
    /** 발표 자료의 테마 색. 읽지 못하면 비어 있다. */
    themeColors?: string[];
    /** 그림(PNG)으로 복사한다. 있으면 넣기 단추 대신 선다. */
    onCopyImage?: () => void;
    /** 슬라이드에서 고른 그림에 할 일. */
    slideBar?: Snippet;
  };

  let {
    name,
    detail = "",
    preview,
    look,
    options,
    values,
    onOption,
    canInsert,
    busy,
    error,
    copied,
    onLook,
    onInsert,
    onCopy,
    fixedColor = false,
    settings,
    sized = false,
    count = 1,
    starred,
    onStar,
    recentColors = [],
    themeColors = [],
    onCopyImage,
    slideBar,
  }: Props = $props();

  const size = $derived(look.size ?? insertSize);
  /** 미리보기 그림 크기(px): 아이콘 40px에 배경 둘레를 더한다. 넣는 크기와 상관없이 같은 크기로 보인다. */
  const previewSize = $derived(
    preview
      ? Math.round(
          (40 * svgSize(decodeURIComponent(preview.slice(preview.indexOf(",") + 1)))) / size,
        )
      : 40,
  );

  /** 브라우저가 화면에서 색을 따게 해 주면(EyeDropper) 스포이드를 둔다. */
  const canPick = typeof window !== "undefined" && "EyeDropper" in window;
  async function pickColor(): Promise<void> {
    try {
      const dropper = new (
        window as unknown as {
          EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> };
        }
      ).EyeDropper();
      const { sRGBHex } = await dropper.open();
      onLook({ color: sRGBHex.toLowerCase() });
    } catch {
      // Esc로 그만두면 그대로 둔다.
    }
  }

  /** 접어 둔 설정을 펼쳤는지. 이 기기에 기억한다. */
  const moreKey = "munui.more";
  let more = $state(read(moreKey) === "1");
  function toggleMore(): void {
    more = !more;
    write(moreKey, more ? "1" : "0");
  }
  const foldable = $derived(Boolean(settings) || sized);
  /** 접은 설정의 id. */
  const moreId = $props.id();
  const many = $derived(count > 1);
  const insertLabel = $derived(many ? t("insert.many", { count }) : t("insert.button"));
  /** 넣기 단추. PowerPoint 밖에서는 그림으로 복사하는 단추가 된다. */
  const main = $derived(
    onCopyImage
      ? {
          glyph: "copy" as const,
          text: t("insert.image"),
          label: t("insert.imageHint"),
          run: onCopyImage,
        }
      : { glyph: "insert" as const, text: t("insert.label"), label: insertLabel, run: onInsert },
  );
  const cell =
    "flex items-center justify-center -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent";
</script>

{#snippet swatches(list: string[], label: string)}
  <div
    role="group"
    aria-label={label}
    title={label}
    class={["grid h-9 grid-cols-8 bg-surface-50-950"]}
  >
    {#each list as color (color)}
      <button
        type="button"
        aria-label={color.toUpperCase()}
        title={`${label} ${color.toUpperCase()}`}
        aria-pressed={color === look.color.toLowerCase()}
        class={[
          "flex items-center justify-center bg-surface-50-950 -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent",
          color === look.color.toLowerCase() && "shadow-[inset_0_-2px_0] shadow-accent",
        ]}
        onclick={() => onLook({ color })}
      >
        <span
          aria-hidden="true"
          class={["size-3.5 border border-line-structure"]}
          style:background-color={color}
        ></span>
      </button>
    {/each}
  </div>
{/snippet}

<!-- 작업창이 낮으면 판이 안에서 스크롤하고, 넣기 단추 줄은 늘 바닥에 붙어 보인다. 넓으면(48rem부터) 격자 옆에 선다. -->
<section
  aria-label={t("insert.label")}
  class={[
    "relative @container min-h-0 overflow-y-auto border-t border-line-structure [scrollbar-width:none] @3xl/pane:w-80 @3xl/pane:shrink-0 @3xl/pane:border-s @3xl/pane:border-t-0",
  ]}
>
  {@render slideBar?.()}
  <div class={["grid auto-rows-[minmax(2.25rem,auto)] grid-cols-4 gap-px bg-line-division"]}>
    <!-- 미리보기, 이름, 별, 색, 스포이드가 한 줄이다. -->
    <div
      class={["col-span-4 flex h-16 items-stretch divide-x divide-line-division bg-surface-50-950"]}
    >
      <div
        class={[
          "flex w-20 shrink-0 items-center justify-center overflow-hidden bg-surface-50 keyline",
        ]}
      >
        {#if preview}
          <!-- 아이콘은 늘 40px. 배경이 있으면 그림이 둘레만큼 커져도 줄 안에 든다. -->
          <img
            src={preview}
            alt={t("insert.preview", { name: name ?? "" })}
            width={previewSize}
            height={previewSize}
            style:width={`${previewSize}px`}
            style:height={`${previewSize}px`}
          />
        {/if}
      </div>
      <p class={["flex min-w-0 flex-1 items-center gap-1.5 ps-3 text-sm font-semibold"]}>
        {#if many}
          <span
            class={[
              "shrink-0 self-center bg-surface-950-50 px-1.5 text-xs leading-5 text-surface-50-950 tabular-nums",
            ]}
          >
            {count}
          </span>
        {/if}
        <span class={["flex min-w-0 flex-col"]} title={[name, detail].filter(Boolean).join(" · ")}>
          <span class={["truncate leading-tight"]}>{name ?? ""}</span>
          {#if detail}
            <span class={["truncate text-xs leading-tight font-normal text-surface-700-300"]}>
              {detail}
            </span>
          {/if}
        </span>
      </p>
      {#if starred !== undefined && name}
        <button
          type="button"
          aria-label={starred ? t("favorite.remove") : t("favorite.add")}
          title={starred ? t("favorite.remove") : t("favorite.add")}
          aria-pressed={starred}
          class={["w-10 shrink-0", cell]}
          onclick={onStar}
        >
          <Glyph name={starred ? "starred" : "star"} />
        </button>
      {/if}

      {#if fixedColor}
        <span
          role="img"
          aria-label={t("insert.fixedColor")}
          title={t("insert.fixedColor")}
          class={["flex w-10 shrink-0 items-center justify-center text-surface-700-300"]}
        >
          <Glyph name="look-color" />
        </span>
      {:else}
        <label
          title={`${t("insert.color")} ${look.color.toUpperCase()}`}
          class={[
            "flex w-10 shrink-0 cursor-pointer items-center justify-center hover:bg-accent-hover",
          ]}
        >
          <input
            type="color"
            aria-label={t("insert.color")}
            class={["swatch size-5 shrink-0 cursor-pointer"]}
            value={look.color}
            oninput={(event) => onLook({ color: event.currentTarget.value })}
          />
        </label>
        {#if canPick}
          <button
            type="button"
            aria-label={t("insert.eyedropper")}
            title={t("insert.eyedropper")}
            class={["w-10 shrink-0", cell]}
            onclick={pickColor}
          >
            <Glyph name="eyedropper" />
          </button>
        {/if}
      {/if}
    </div>

    {#each options as option (option.key)}
      <div class={["col-span-4 grid"]}>
        <StepSlider
          {option}
          glyph={option.key === "weight" ? "weight" : undefined}
          value={values[option.key] as string | number | undefined}
          onChange={(value) => onOption(option.key, value)}
        />
      </div>
    {/each}

    {#if foldable && more}
      <div id={moreId} class={["col-span-4 grid gap-px"]}>
        {#if !fixedColor && themeColors.length > 0}
          {@render swatches(themeColors, t("insert.themeColors"))}
        {/if}
        {#if !fixedColor && recentColors.length > 0}
          {@render swatches(recentColors, t("insert.recentColors"))}
        {/if}
        {#if sized}
          <div
            role="radiogroup"
            aria-label={t("insert.size")}
            title={t("insert.size")}
            class={["grid h-9 grid-cols-[2.5rem_repeat(4,1fr)] gap-px bg-line-division"]}
          >
            <span class={["flex items-center justify-center bg-surface-50-950"]}>
              <Glyph name="size" />
            </span>
            {#each insertSizes as step (step.value)}
              <label
                title={`${step.label} · ${step.value}pt`}
                class={[
                  "relative flex cursor-pointer items-center justify-center text-xs tabular-nums -outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent",
                  size === step.value
                    ? "bg-surface-200-800 font-semibold text-surface-950-50"
                    : "bg-surface-50-950 text-surface-700-300 hover:bg-accent-hover",
                ]}
              >
                <input
                  type="radio"
                  name="insert-size"
                  aria-label={`${step.label} · ${step.value}pt`}
                  class={["absolute inset-0 size-full cursor-pointer opacity-0"]}
                  value={step.value}
                  checked={size === step.value}
                  onchange={() => onLook({ size: step.value })}
                />
                <span aria-hidden="true">{step.value}pt</span>
              </label>
            {/each}
          </div>
        {/if}
        {#if settings}
          <div class={["bg-surface-50-950"]}>{@render settings()}</div>
        {/if}
      </div>
    {/if}

    <button
      type="button"
      aria-label={main.label}
      title={canInsert || onCopyImage ? main.label : t("insert.outside")}
      class={[
        "sticky bottom-0 z-10 col-span-2 flex h-11 items-center justify-center gap-2 bg-accent text-on-tone outline-offset-[-4px] hover:bg-accent-mid focus-visible:outline-2 focus-visible:outline-on-tone disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
      ]}
      disabled={!name || (!canInsert && !onCopyImage) || busy}
      onclick={main.run}
    >
      <Glyph name={onCopyImage && copied ? "check" : main.glyph} />
      <span aria-hidden="true" class={["truncate text-sm font-semibold tabular-nums"]}>
        {main.text}{many && !onCopyImage ? ` ${count}` : ""}
      </span>
    </button>
    <button
      type="button"
      aria-label={t("insert.copy")}
      title={t("insert.copy")}
      class={[
        foldable ? "col-span-1" : "col-span-2",
        "sticky bottom-0 z-10",
        "bg-surface-50-950 disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
        cell,
      ]}
      disabled={!name}
      onclick={onCopy}
    >
      <Glyph name={onCopyImage ? "code" : copied ? "check" : "copy"} />
    </button>
    {#if foldable}
      <button
        type="button"
        aria-label={t("insert.more")}
        title={t("insert.more")}
        aria-expanded={more}
        aria-controls={moreId}
        class={[
          "sticky bottom-0 z-10",
          more
            ? "flex items-center justify-center bg-surface-200-800 text-surface-950-50 -outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
            : [cell, "bg-surface-50-950"],
        ]}
        onclick={toggleMore}
      >
        <Glyph name="sliders" />
      </button>
    {/if}
  </div>

  <p role="status" class={["sr-only"]}>{copied ? t("insert.copied") : ""}</p>
  {#if error}
    <p
      role="alert"
      class={["border-t border-line-division px-3 py-1.5 text-xs text-error-700-300"]}
    >
      {error}
    </p>
  {/if}
</section>
