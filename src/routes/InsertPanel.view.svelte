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
  import Glyph from "./Glyph.view.svelte";
  import StepSlider from "./StepSlider.view.svelte";

  type Props = {
    name: string | null;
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
    /** 복사 단추의 이름. AI 컬러 세트는 PNG를 복사한다. */
    copyLabel?: string;
    /** 넣는 크기 단계를 접힌 설정에 둘지. */
    sized?: boolean;
    /** 한 번에 넣을 아이콘 수. 둘 이상이면 넣기 단추에 수를 적는다. */
    count?: number;
    /** 고른 아이콘이 즐겨찾기에 들었는지. undefined면 별을 두지 않는다(AI 그림). */
    starred?: boolean;
    onStar?: () => void;
    /** 최근 쓴 색. 새것부터. */
    recentColors?: string[];
  };

  let {
    name,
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
    copyLabel,
    sized = false,
    count = 1,
    starred,
    onStar,
    recentColors = [],
  }: Props = $props();

  const size = $derived(look.size ?? insertSize);
  /** 미리보기 그림 크기(px): 아이콘 56px에 배경 둘레를 더한다. 넣는 크기와 상관없이 같은 크기로 보인다. */
  const previewSize = $derived(
    preview?.startsWith("data:image/svg")
      ? Math.round(
          (56 * svgSize(decodeURIComponent(preview.slice(preview.indexOf(",") + 1)))) / size,
        )
      : 56,
  );

  /** 넣는 크기 단계. 셀렉트 슬라이더가 받는 꼴이다. */
  const sizeOption: ChoiceOption = $derived({
    kind: "choice",
    key: "size",
    label: t("insert.size"),
    default: insertSize,
    choices: insertSizes.map((step) => ({
      value: step.value,
      label: `${step.label} · ${step.value}pt`,
    })),
  });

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
  let more = $state(readMore());
  function readMore(): boolean {
    try {
      return localStorage.getItem(moreKey) === "1";
    } catch {
      return false;
    }
  }
  function toggleMore(): void {
    more = !more;
    try {
      localStorage.setItem(moreKey, more ? "1" : "0");
    } catch {
      // 저장하지 못해도 이번 작업창에서는 펼친 채 둔다.
    }
  }
  const foldable = $derived(Boolean(settings) || sized);
  /** 접은 설정의 id. 찾기와 만들기 탭에 넣기 판이 둘이라 겹치지 않게 만든다. */
  const moreId = $props.id();
  const many = $derived(count > 1);
  const insertLabel = $derived(many ? t("insert.many", { count }) : t("insert.button"));
  const cell =
    "flex items-center justify-center -outline-offset-2 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent";
</script>

<!-- 작업창이 낮으면 판이 안에서 스크롤하고, 넣기 단추 줄은 늘 바닥에 붙어 보인다. 넓으면(48rem부터) 격자 옆에 선다. -->
<section
  aria-label={t("insert.label")}
  class={[
    "relative @container min-h-0 overflow-y-auto border-t border-line-structure [scrollbar-width:none] @3xl/pane:w-80 @3xl/pane:shrink-0 @3xl/pane:border-s @3xl/pane:border-t-0",
  ]}
>
  <div class={["grid auto-rows-[minmax(2.5rem,auto)] grid-cols-4 gap-px bg-line-division"]}>
    <div
      class={[
        "col-span-2 row-span-2 flex min-h-24 items-center [@media(max-height:30rem)]:min-h-20 justify-center bg-surface-50 keyline",
      ]}
    >
      {#if preview}
        <!-- 아이콘은 늘 56px. 배경이 있으면 그림이 둘레만큼 커서 칸 높이를 미리 그만큼 잡아 둔다. -->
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
    <p class={["col-span-2 flex items-stretch bg-surface-50-950"]}>
      <span class={["flex min-w-0 flex-1 items-center gap-1.5 ps-3 text-sm font-semibold"]}>
        {#if many}
          <span class={["shrink-0 bg-accent px-1.5 text-xs leading-5 text-on-tone tabular-nums"]}>
            {count}
          </span>
        {/if}
        <span class={["truncate"]}>{name ?? ""}</span>
      </span>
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
    </p>
    {#if fixedColor}
      <p
        class={["col-span-2 flex items-center bg-surface-50-950 px-3 text-xs text-surface-700-300"]}
      >
        {t("insert.fixedColor")}
      </p>
    {:else}
      <div class={["col-span-2 flex items-stretch bg-surface-50-950"]}>
        <label
          title={t("insert.color")}
          class={["flex flex-1 cursor-pointer items-center gap-2 ps-3 pe-2"]}
        >
          <input
            type="color"
            aria-label={t("insert.color")}
            class={["swatch size-5 shrink-0 cursor-pointer"]}
            value={look.color}
            oninput={(event) => onLook({ color: event.currentTarget.value })}
          />
          <span
            aria-hidden="true"
            class={[
              "hidden text-xs text-surface-700-300 uppercase tabular-nums @min-[17.5rem]:inline",
            ]}
          >
            {look.color}
          </span>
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
      </div>
    {/if}

    {#if !fixedColor && recentColors.length > 0}
      <div
        role="group"
        aria-label={t("insert.recentColors")}
        title={t("insert.recentColors")}
        class={["col-span-4 grid grid-cols-8 bg-surface-50-950"]}
      >
        {#each recentColors as color (color)}
          <button
            type="button"
            aria-label={color.toUpperCase()}
            title={color.toUpperCase()}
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
    {/if}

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
        {#if sized}
          <StepSlider
            option={sizeOption}
            glyph="size"
            value={size}
            onChange={(value) => onLook({ size: Number(value) })}
          />
        {/if}
        {#if settings}
          <div class={["bg-surface-50-950"]}>{@render settings()}</div>
        {/if}
      </div>
    {/if}

    <button
      type="button"
      aria-label={insertLabel}
      title={canInsert ? insertLabel : t("insert.outside")}
      class={[
        "sticky bottom-0 z-10 col-span-2 flex items-center justify-center gap-2 bg-accent text-on-tone outline-offset-[-4px] hover:bg-accent-mid focus-visible:outline-2 focus-visible:outline-on-tone disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
      ]}
      disabled={!name || !canInsert || busy}
      onclick={onInsert}
    >
      <Glyph name="insert" />
      {#if many}<span aria-hidden="true" class={["text-sm font-semibold tabular-nums"]}>
          {count}
        </span>{/if}
    </button>
    <button
      type="button"
      aria-label={copyLabel ?? t("insert.copy")}
      title={copyLabel ?? t("insert.copy")}
      class={[
        foldable ? "col-span-1" : "col-span-2",
        "sticky bottom-0 z-10",
        "bg-surface-50-950 disabled:bg-surface-100-900 disabled:opacity-100 disabled:text-surface-500",
        cell,
      ]}
      disabled={!name}
      onclick={onCopy}
    >
      <Glyph name={copied ? "check" : "copy"} />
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
            ? "flex items-center justify-center bg-accent-mid text-on-tone -outline-offset-2 focus-visible:outline-2 focus-visible:outline-on-tone"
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
