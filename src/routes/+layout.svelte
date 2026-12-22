<script lang="ts">
  import "../app.css";
  import { onNavigate } from "$app/navigation";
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

  /** 웹 페이지 사이는 짧게 겹쳐 바꾼다. 같은 페이지 안의 이동과 작업창은 그대로 둔다. */
  onNavigate((navigation) => {
    if (!document.startViewTransition || !counted) return;
    if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;
    return new Promise((ready) => {
      document.startViewTransition(async () => {
        ready();
        await navigation.complete;
      });
    });
  });
</script>

{@render children()}
{#if counted && visitCount.asking}
  <AskVisits onChoose={visitCount.choose} />
{/if}
