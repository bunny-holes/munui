<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "#lib/shared/i18n/index.js";
  import IconPicker from "../IconPicker.container.svelte";
  import Flags from "../Flags.container.svelte";
  import Hint from "../Hint.view.svelte";
  import PaneTabs from "../PaneTabs.view.svelte";
  import Photos from "../Photos.container.svelte";

  const tabs = [
    { value: "icons", label: "tabs.icons", glyph: "shapes" },
    { value: "flags", label: "tabs.flags", glyph: "flag" },
    { value: "photos", label: "tabs.photos", glyph: "photo" },
  ] as const;
  let tab = $state<(typeof tabs)[number]["value"]>("icons");
  /** 사진과 국기 탭은 처음 열 때 그리고, 그 뒤로는 숨기기만 해 찾던 것이 남는다. 열기 전에는 제공처에 아무 요청도 가지 않는다. */
  let photosOpened = $state(false);
  let flagsOpened = $state(false);
  /** Windows용 PowerPoint는 작업창 오른쪽 위에 12px 손잡이를 덧그린다. 그 자리의 심볼을 비켜 놓는다. */
  let handle = $state(false);
  onMount(() => {
    handle = /[?&]_host_Info=[^&]*Win32/i.test(location.search);
  });
</script>

<svelte:head>
  <title>{t("pane.title")}</title>
  <!-- PowerPoint가 여는 화면이라 검색에 나올 까닭이 없다. -->
  <meta name="robots" content="noindex" />
</svelte:head>

<!-- 탭은 세 화면의 검색 줄 앞자리에 겹쳐 선다. 화면마다 --tabs-w만큼 비운다. -->
<div
  data-pane
  class={[
    "relative h-dvh overflow-clip bg-surface-50-950 [--tabs-w:6.75rem] max-[19.5rem]:[--tabs-w:5.25rem]",
    handle ? "[--handle-w:0.75rem]" : "[--handle-w:0rem]",
  ]}
>
  <PaneTabs
    {tabs}
    {tab}
    onTab={(next) => {
      tab = next;
      if (next === "photos") photosOpened = true;
      if (next === "flags") flagsOpened = true;
    }}
  >
    {#snippet panel(value)}
      {#if value === "icons"}
        <IconPicker />
      {:else if value === "flags"}
        {#if flagsOpened}<Flags />{/if}
      {:else if photosOpened}
        <Photos />
      {/if}
    {/snippet}
  </PaneTabs>
</div>
<Hint />
