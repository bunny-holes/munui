<script lang="ts">
  import { page } from "$app/state";
  import SharedSet from "./SharedSet.container.svelte";
</script>

<svelte:head>
  <title>무늬 AI 세트</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<SharedSet id={page.params.id ?? null} />
