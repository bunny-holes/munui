<script lang="ts">
  import { resolve } from "$app/paths";
  import { t, tSplit } from "#lib/shared/i18n/index.js";

  const link = "text-primary-700-300 underline";
  const contact = $derived(tSplit("support.contact", "link"));
</script>

<svelte:head>
  <title>{t("support.title")}</title>
</svelte:head>

<main class={["mx-auto flex max-w-2xl flex-col gap-4 p-6"]}>
  <h1 class={["h2"]}>{t("support.title")}</h1>
  <p>{t("support.lead")}</p>
  <h2 class={["h4"]}>{t("support.howTo")}</h2>
  <ol class={["list-decimal pl-6"]}>
    <li>{t("support.step1")}</li>
    <li>{t("support.step2")}</li>
    <li>{t("support.step3")}</li>
  </ol>
  <p>{t("support.double")}</p>
  <h2 class={["h4"]}>{t("support.trouble")}</h2>
  <ul class={["list-disc pl-6"]}>
    <li>{t("support.empty")}</li>
    <li>{t("support.update")}</li>
  </ul>
  <p>
    {contact[0]}<a class={[link]} href={resolve("/suggestions")}>
      {t("page.suggestions")}
    </a>{contact[1]}
  </p>
  <p>
    <a class={[link]} href={`${resolve("/")}#install`}>{t("support.install")}</a> ·
    <a class={[link]} href={resolve("/privacy")}>{t("footer.privacy")}</a>
  </p>
</main>
