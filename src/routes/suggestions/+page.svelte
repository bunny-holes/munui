<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import PageHead from "../PageHead.view.svelte";
  import Suggestions from "./Suggestions.container.svelte";
</script>

<PageHead
  title={t("suggestions.title")}
  description={t("suggestions.description")}
  path="/suggestions"
/>

<Suggestions />
