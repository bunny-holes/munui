<!-- @component 찾기 탭의 "AI로 그리기" 칸. 검색 결과 격자 맨 앞에 한 칸(반짝이 심볼)으로 서고, 맞는 아이콘이 없으면 반짝이와 검색어, 오늘 남은 장수를 크게 보인다. 쓰는 장수와 까닭은 툴팁에 둔다. 누르면 그 검색어로 안 4개를 그린다. -->
<script lang="ts">
  import type { AiQuota } from "#lib/entities/ai-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph from "./Glyph.view.svelte";

  type Props = {
    query: string;
    /** 결과가 없을 때 넓게 선다. */
    big: boolean;
    quota: AiQuota | null;
    /** 한 번 그릴 때 쓰는 장수와 그리는 안의 수. */
    cost: number;
    count: number;
    /** 오늘 몫이 모자라거나 그리는 중이면 false. */
    enabled: boolean;
    onDraw: () => void;
  };

  let { query, big, quota, cost, count, enabled, onDraw }: Props = $props();

  const quoted = $derived(t("elsewhere.quote", { text: query.trim() }));
  const note = $derived(
    quota && quota.left < cost
      ? t("aiSketch.noQuota")
      : quota
        ? t("aiSketch.noteLeft", { count, cost, left: quota.left })
        : t("aiSketch.note", { count, cost }),
  );
</script>

{#if big}
  <button
    type="button"
    aria-label={t("aiSketch.tileFor", { query: quoted })}
    title={note}
    class={[
      "flex w-full items-center gap-3 border-y border-surface-950-50 px-3 py-3 text-start -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:text-surface-500 disabled:hover:bg-transparent",
    ]}
    disabled={!enabled}
    onclick={onDraw}
  >
    <span
      class={[
        "flex size-10 shrink-0 items-center justify-center bg-surface-950-50 text-surface-50-950",
      ]}
    >
      <Glyph name="spark" />
    </span>
    <span aria-hidden="true" class={["min-w-0 flex-1 truncate text-sm font-semibold"]}
      >{query.trim()}</span
    >
    {#if quota}
      <span
        aria-hidden="true"
        class={[
          "shrink-0 text-xs tabular-nums",
          quota.left < cost ? "text-error-700-300" : "text-surface-700-300",
        ]}>{quota.left}/{quota.limit}</span
      >
    {/if}
  </button>
{:else}
  <button
    type="button"
    title={`${t("aiSketch.tileFor", { query: quoted })} · ${note}`}
    aria-label={t("aiSketch.tileFor", { query: quoted })}
    class={[
      "flex aspect-square w-full flex-col items-center justify-center gap-1 px-1 select-none -outline-offset-2 hover:bg-surface-100-900 focus-visible:outline-2 focus-visible:outline-surface-500 disabled:text-surface-500 disabled:hover:bg-transparent",
    ]}
    disabled={!enabled}
    onclick={onDraw}
  >
    <Glyph name="spark" />
  </button>
{/if}
