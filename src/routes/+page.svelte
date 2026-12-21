<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import Landing from "./Landing.view.svelte";
</script>

<svelte:head>
  <title>{t("landing.title")}</title>
  <meta name="description" content={t("landing.description")} />
</svelte:head>

<Landing />
