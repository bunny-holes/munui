<script lang="ts">
  import "../app.css";
  import { page } from "$app/state";
  import AskVisits from "./AskVisits.view.svelte";
  import type { LayoutProps } from "./$types";
  import { visitCount } from "./visit-count.svelte.js";

  let { children }: LayoutProps = $props();

  /** 작업창은 회사 문서 옆에서 도는 화면이라 방문을 세지 않고 묻지도 않는다. */
  const counted = $derived(!page.url.pathname.startsWith("/pane"));
  $effect(() => {
    if (counted) visitCount.start();
  });
</script>

{@render children()}
{#if counted && visitCount.asking}
  <AskVisits onChoose={visitCount.choose} />
{/if}
