<script lang="ts">
  import { fetchSamples, iconSets, type SetSamples } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import PageHead from "./PageHead.view.svelte";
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

<PageHead
  title={t("landing.title")}
  description={t("landing.description", { sets: iconSets.length })}
  path="/"
/>

<Landing {samples} />
