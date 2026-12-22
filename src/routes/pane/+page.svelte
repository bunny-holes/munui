<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import IconPicker from "../IconPicker.container.svelte";
</script>

<svelte:head>
  <title>{t("pane.title")}</title>
</svelte:head>

<div data-pane class={["h-dvh bg-surface-50-950"]}>
  <IconPicker />
</div>
