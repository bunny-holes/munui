<!-- @component 고른 아이콘의 미리보기와 색, 그 아래 모양 설정(배경, 스타일, 채움), 세트가 넣기 판에 꺼낸 값(굵기 같은 것), 넣기와 복사. 위의 아이콘 격자와 같은 네 칸에 맞춘다. -->
<script lang="ts">
  import type {
    ChoiceOption,
    IconLook,
    OptionValue,
    OptionValues,
  } from "#lib/entities/icon-set/index.js";
  import type { Snippet } from "svelte";
  import { insertSize, svgSize } from "#lib/entities/icon-set/index.js";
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
    /** 미리보기 아래에 늘 펼쳐 두는 모양 설정(배경, 세트, 스타일, 채움). */
    settings?: Snippet;
    /** 복사 단추의 이름. AI 컬러 세트는 PNG를 복사한다. */
    copyLabel?: string;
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
  }: Props = $props();

  /** 미리보기 그림 크기(px): 아이콘 56px에 배경 둘레를 더한다. */
  const previewSize = $derived(
    preview
      ? Math.round(
          (56 * svgSize(decodeURIComponent(preview.slice(preview.indexOf(",") + 1)))) / insertSize,
        )
      : 56,
  );
</script>

<section aria-label={t("insert.label")} class={["border-t border-surface-950-50"]}>
  <div class={["grid auto-rows-[minmax(2.5rem,auto)] grid-cols-4 gap-px bg-surface-200-800"]}>
    <div
      class={[
        "col-span-2 row-span-2 flex min-h-24 items-center justify-center bg-surface-50 keyline",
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
      {:else if !name}
        <p class={["px-2 text-center text-xs text-surface-700"]}>
          {t("insert.hint1")}<br />{t("insert.hint2")}
        </p>
      {/if}
    </div>
    <p class={["col-span-2 flex items-center bg-surface-50-950 px-3 text-sm font-semibold"]}>
      <span class={["truncate"]}>{name ?? t("insert.pick")}</span>
    </p>
    {#if fixedColor}
      <p
        class={["col-span-2 flex items-center bg-surface-50-950 px-3 text-xs text-surface-700-300"]}
      >
        {t("insert.fixedColor")}
      </p>
    {:else}
      <label class={["col-span-2 flex items-center justify-between bg-surface-50-950 px-3"]}>
        <span class={["text-xs"]}>{t("insert.color")}</span>
        <span class={["flex items-center gap-2"]}>
          <span aria-hidden="true" class={["text-xs text-surface-700-300 uppercase tabular-nums"]}
            >{look.color}</span
          >
          <input
            type="color"
            class={["swatch size-5 cursor-pointer"]}
            value={look.color}
            oninput={(event) => onLook({ color: event.currentTarget.value })}
          />
        </span>
      </label>
    {/if}

    {#if settings}
      <div class={["col-span-4 bg-surface-50-950"]}>{@render settings()}</div>
    {/if}

    {#each options as option (option.key)}
      <div class={["col-span-4 grid"]}>
        <StepSlider
          {option}
          value={values[option.key] as string | number | undefined}
          onChange={(value) => onOption(option.key, value)}
        />
      </div>
    {/each}

    <button
      type="button"
      aria-label={t("insert.button")}
      title={t("insert.button")}
      class={[
        "col-span-2 flex items-center justify-center bg-surface-950-50 text-surface-50-950 outline-offset-[-4px] hover:bg-surface-800-200 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:bg-surface-100-900 disabled:text-surface-500",
      ]}
      disabled={!name || !canInsert || busy}
      onclick={onInsert}
    >
      <Glyph name="insert" />
    </button>
    <button
      type="button"
      aria-label={copyLabel ?? t("insert.copy")}
      title={copyLabel ?? t("insert.copy")}
      class={[
        "col-span-2 flex items-center justify-center bg-surface-50-950 -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:bg-surface-100-900 disabled:text-surface-500",
      ]}
      disabled={!name}
      onclick={onCopy}
    >
      <Glyph name={copied ? "check" : "copy"} />
    </button>
  </div>

  <p role="status" class={["sr-only"]}>{copied ? t("insert.copied") : ""}</p>
  {#if error}
    <p
      role="alert"
      class={["border-t border-surface-200-800 px-3 py-1.5 text-xs text-error-700-300"]}
    >
      {error}
    </p>
  {:else if !canInsert}
    <p class={["border-t border-surface-200-800 px-3 py-1.5 text-xs text-surface-700-300"]}>
      {t("insert.outside")}
    </p>
  {/if}
</section>
