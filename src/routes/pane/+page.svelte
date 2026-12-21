<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import AiMaker from "../AiMaker.container.svelte";
  import IconPicker from "../IconPicker.container.svelte";
  import PaneTabs, { type PaneTab } from "../PaneTabs.view.svelte";

  let tab = $state<PaneTab>("find");
  /** 만들기 탭을 한 번 열었으면 그 뒤로는 숨기기만 해 만들던 것이 남는다. */
  let making = $state(false);
  /** 소개 페이지의 체험 작업창(?try)에는 찾기만 둔다. */
  const trial = new URLSearchParams(location.search).has("try");
</script>

<svelte:head>
  <title>{t("pane.title")}</title>
</svelte:head>

<div data-pane class={["flex h-dvh flex-col bg-surface-50-950"]}>
  {#if !trial}
    <PaneTabs
      {tab}
      onTab={(next) => {
        tab = next;
        if (next === "make") making = true;
      }}
    />
  {/if}
  <div class={["min-h-0 flex-1", tab !== "find" && "hidden"]}>
    <IconPicker ai={!trial} />
  </div>
  {#if making}
    <div class={["min-h-0 flex-1", tab !== "make" && "hidden"]}>
      <AiMaker />
    </div>
  {/if}
</div>
