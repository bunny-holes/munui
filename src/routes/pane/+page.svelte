<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import IconPicker from "../IconPicker.container.svelte";
  import PaneTabs from "../PaneTabs.view.svelte";
  import Photos from "../Photos.container.svelte";

  const tabs = [
    { value: "icons", label: "tabs.icons", glyph: "shapes" },
    { value: "photos", label: "tabs.photos", glyph: "photo" },
  ] as const;
  let tab = $state<(typeof tabs)[number]["value"]>("icons");
  /** 사진 탭은 처음 열 때 그리고, 그 뒤로는 숨기기만 해 찾던 것이 남는다. 열기 전에는 제공처에 아무 요청도 가지 않는다. */
  let photosOpened = $state(false);
  /** 소개 페이지의 체험 작업창(?try)에는 아이콘만 둔다. */
  const trial = new URLSearchParams(location.search).has("try");
</script>

<svelte:head>
  <title>{t("pane.title")}</title>
</svelte:head>

<div data-pane class={["flex h-dvh flex-col bg-surface-50-950"]}>
  {#if !trial}
    <PaneTabs
      {tabs}
      {tab}
      onTab={(next) => {
        tab = next;
        if (next === "photos") photosOpened = true;
      }}
    />
  {/if}
  <div class={["min-h-0 flex-1", tab !== "icons" && "hidden"]}>
    <IconPicker />
  </div>
  {#if photosOpened}
    <div class={["min-h-0 flex-1", tab !== "photos" && "hidden"]}>
      <Photos />
    </div>
  {/if}
</div>
