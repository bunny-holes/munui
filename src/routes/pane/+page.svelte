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
</script>

<svelte:head>
  <title>{t("pane.title")}</title>
  <!-- PowerPoint가 여는 화면이라 검색에 나올 까닭이 없다. -->
  <meta name="robots" content="noindex" />
</svelte:head>

<!-- 탭은 두 화면의 검색 줄 앞자리에 겹쳐 선다. 화면마다 --tabs-w만큼 비운다. -->
<div
  data-pane
  class={["relative flex h-dvh flex-col overflow-clip bg-surface-50-950 [--tabs-w:4.75rem]"]}
>
  <PaneTabs
    {tabs}
    {tab}
    onTab={(next) => {
      tab = next;
      if (next === "photos") photosOpened = true;
    }}
  />
  <div class={["min-h-0 flex-1", tab !== "icons" && "hidden"]}>
    <IconPicker />
  </div>
  {#if photosOpened}
    <div class={["min-h-0 flex-1", tab !== "photos" && "hidden"]}>
      <Photos />
    </div>
  {/if}
</div>
