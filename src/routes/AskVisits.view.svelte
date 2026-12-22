<!-- @component 방문 통계를 세어도 되는지 묻는 띠. 허용과 거절을 같은 크기와 모양으로 둔다. 고르기 전에도 페이지는 그대로 쓸 수 있다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { t } from "#lib/shared/i18n/index.js";

  type Props = { onChoose: (choice: "yes" | "no") => void };
  let { onChoose }: Props = $props();

  const focus = "-outline-offset-4 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

<section
  aria-label={t("visits.title")}
  class={[
    "sticky bottom-0 z-50 border-t border-surface-950-50 bg-surface-50-950 text-surface-950-50",
  ]}
>
  <div class={["mx-auto flex max-w-6xl flex-col sm:flex-row sm:items-stretch"]}>
    <p class={["flex-1 px-6 py-4 text-sm"]}>
      {t("visits.ask")}
      <a
        class={["whitespace-nowrap underline underline-offset-4"]}
        href={`${resolve("/privacy")}#visits`}
      >
        {t("visits.more")}
      </a>
    </p>
    <div class={["flex border-t border-surface-200-800 sm:border-t-0"]}>
      {#each ["no", "yes"] as const as choice (choice)}
        <button
          type="button"
          class={[
            "h-12 flex-1 border-surface-200-800 px-8 text-sm font-semibold hover:bg-surface-100-900 not-first:border-s sm:h-auto sm:min-h-12 sm:border-s",
            focus,
          ]}
          onclick={() => onChoose(choice)}
        >
          {t(`visits.${choice}`)}
        </button>
      {/each}
    </div>
  </div>
</section>
