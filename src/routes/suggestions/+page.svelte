<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import Suggestions from "./Suggestions.container.svelte";
</script>

<svelte:head>
  <title>{t("suggestions.title")}</title>
  <meta name="description" content={t("suggestions.description")} />
</svelte:head>

<Suggestions />
