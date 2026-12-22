<script lang="ts">
  import { fetchSamples, iconSets, type SetSamples } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import Landing from "./Landing.view.svelte";

  /** 견본 그림. 받지 못하면 벌 이름만 보인다. */
  let samples = $state.raw<Record<string, SetSamples>>();
  $effect(() => {
    fetchSamples().then(
      (loaded) => (samples = loaded),
      () => undefined,
    );
  });
</script>

<svelte:head>
  <title>{t("landing.title")}</title>
  <meta name="description" content={t("landing.description", { sets: iconSets.length })} />
</svelte:head>

<Landing {samples} />
