<!-- 지원 페이지. 스토어의 지원 주소다. 쓰는 법, 안 될 때, 묻는 곳. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { t, tSplit } from "#lib/shared/i18n/index.js";
  import DocumentPage from "../DocumentPage.view.svelte";
  import PageHead from "../PageHead.view.svelte";

  const link = "text-primary-700-300 underline underline-offset-4";
  const contact = $derived(tSplit("support.contact", "link"));
  const heading = "pt-4 text-xl font-bold";
  const steps = $derived([t("support.step1"), t("support.step2"), t("support.step3")]);
</script>

<PageHead title={t("support.title")} description={t("support.lead")} path="/support" />

<DocumentPage title={t("support.title")}>
  <p>{t("support.lead")}</p>
  <h2 class={[heading]}>{t("support.howTo")}</h2>
  <ol class={["flex flex-col divide-y divide-surface-200-800 border-y border-surface-200-800"]}>
    {#each steps as step, index (step)}
      <li class={["flex gap-4 py-3"]}>
        <span aria-hidden="true" class={["font-semibold text-surface-700-300 tabular-nums"]}>
          {index + 1}
        </span>
        {step}
      </li>
    {/each}
  </ol>
  <p>{t("support.double")}</p>
  <h2 class={[heading]}>{t("support.trouble")}</h2>
  <ul class={["flex list-disc flex-col gap-2 pl-5"]}>
    <li>{t("support.empty")}</li>
    <li>{t("support.update")}</li>
    <li>{t("faq.broken")} {t("faq.brokenAnswer")}</li>
  </ul>
  <h2 class={[heading]}>{t("page.suggestions")}</h2>
  <p>
    {contact[0]}<a class={[link]} href={resolve("/suggestions")}>
      {t("page.suggestions")}
    </a>{contact[1]}
  </p>
  <p class={["flex flex-wrap gap-x-4 border-t border-surface-200-800 pt-5 text-sm"]}>
    <a class={[link]} href={`${resolve("/")}#install`}>{t("support.install")}</a>
    <a class={[link]} href={`${resolve("/")}#faq`}>{t("faq.title")}</a>
    <a class={[link]} href={resolve("/privacy")}>{t("footer.privacy")}</a>
  </p>
</DocumentPage>
