<!-- 개인정보처리방침. 법적 문서라 한국어가 원문이고, 다른 언어로 보일 때는 머리에 원문이 우선한다고 적는다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { locale, t, tSplit } from "#lib/shared/i18n/index.js";
  import DocumentPage from "../DocumentPage.view.svelte";
  import PageHead from "../PageHead.view.svelte";
  import { visitCount } from "../visit-count.svelte.js";

  const link = "text-primary-700-300 underline";
  const suggestions = $derived(tSplit("privacy.suggestionsBody", "link"));
  const contact = $derived(tSplit("privacy.contact", "link"));
</script>

<PageHead title={t("privacy.title")} path="/privacy" />

<DocumentPage title={t("privacy.title")}>
  {#if locale.language !== "ko"}
    <p class={["text-sm text-surface-600-400"]}>{t("privacy.translation")}</p>
  {/if}
  <p>{t("privacy.effective")}</p>
  <p>{t("privacy.intro")}</p>
  <h2 class={["pt-4 text-xl font-semibold"]}>{t("privacy.documents")}</h2>
  <p>{t("privacy.documentsBody")}</p>
  <h2 class={["pt-4 text-xl font-semibold"]}>{t("privacy.ai")}</h2>
  <p>{t("privacy.aiBody")}</p>
  <h2 class={["pt-4 text-xl font-semibold"]}>{t("privacy.suggestions")}</h2>
  <p>
    {suggestions[0]}<a class={[link]} href={resolve("/suggestions")}>
      {t("page.suggestions")}
    </a>{suggestions[1]}
  </p>
  <h2 id="visits" class={["scroll-mt-6 pt-4 text-xl font-semibold"]}>{t("visits.title")}</h2>
  <p>{t("privacy.visitsBody")}</p>
  <p class={["flex flex-wrap items-center gap-4"]}>
    <span role="status">{t(visitCount.choice === "yes" ? "visits.on" : "visits.off")}</span>
    <button
      type="button"
      class={[
        "h-9 rounded-md border border-line-structure px-4 text-sm font-semibold hover:bg-plane",
      ]}
      onclick={() => visitCount.choose(visitCount.choice === "yes" ? "no" : "yes")}
    >
      {t(visitCount.choice === "yes" ? "visits.stop" : "visits.yes")}
    </button>
  </p>
  <h2 class={["pt-4 text-xl font-semibold"]}>{t("privacy.requests")}</h2>
  <p>{t("privacy.requestsBody")}</p>
  <ul class={["list-disc pl-6"]}>
    <li>{t("privacy.cloudflare")}</li>
    <li>{t("privacy.cloudflareInsights")}</li>
    <li>{t("privacy.google")}</li>
    <li>{t("privacy.microsoft")}</li>
    <li>{t("privacy.photos")}</li>
  </ul>
  <p>
    {contact[0]}<a class={[link]} href={resolve("/support")}>{t("support.title")}</a>{contact[1]}
  </p>
</DocumentPage>
