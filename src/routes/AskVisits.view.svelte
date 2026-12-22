<!-- @component 방문 통계를 세어도 되는지 묻는 띠. 허용과 거절을 같은 크기와 모양으로 둔다. 고르기 전에도 페이지는 그대로 쓸 수 있다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { t } from "#lib/shared/i18n/index.js";

  type Props = { onChoose: (choice: "yes" | "no") => void };
  let { onChoose }: Props = $props();

  const focus = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";
</script>

<section
  aria-label={t("visits.title")}
  class={[
    "web sticky bottom-4 z-50 mx-auto w-[calc(100%-2rem)] max-w-3xl rounded-xl border border-line-structure bg-surface-50-950 text-surface-950-50 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)]",
  ]}
>
  <div class={["flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6"]}>
    <p class={["flex-1 text-sm text-surface-600-400"]}>
      {t("visits.ask")}
      <a
        class={["whitespace-nowrap text-surface-950-50 underline underline-offset-4"]}
        href={`${resolve("/privacy")}#visits`}
      >
        {t("visits.more")}
      </a>
    </p>
    <div class={["flex gap-2"]}>
      {#each ["no", "yes"] as const as choice (choice)}
        <button
          type="button"
          class={[
            "h-9 min-w-20 flex-1 rounded-md border border-line-structure px-4 text-sm font-semibold hover:bg-plane",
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
