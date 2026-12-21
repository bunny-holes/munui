<script lang="ts">
  import { page } from "$app/state";
  import { t } from "#lib/shared/i18n/index.js";
  import SharedSet from "./SharedSet.container.svelte";
</script>

<svelte:head>
  <title>{t("shared.title")}</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<SharedSet id={page.params.id ?? null} />
