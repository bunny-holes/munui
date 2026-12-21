<!-- 설치 안내는 소개 페이지의 설치하기 구역으로 옮겼다. 예전 주소로 온 사람을 그리로 보낸다. -->
<script lang="ts">
  import { t, tSplit } from "#lib/shared/i18n/index.js";

  const moved = $derived(tSplit("installPage.moved", "link"));
</script>

<svelte:head>
  <title>{t("installPage.title")}</title>
  <meta http-equiv="refresh" content="0; url=/#install" />
  <link rel="canonical" href="https://munui.xiyo.dev/#install" />
</svelte:head>

<main class={["mx-auto max-w-2xl p-6"]}>
  <p>
    {moved[0]}<a class={["underline"]} href="/#install">{t("installPage.link")}</a>{moved[1]}
  </p>
</main>
