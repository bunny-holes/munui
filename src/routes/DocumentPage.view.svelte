<!-- @component 읽는 페이지(지원, 개인정보처리방침, 라이선스)의 틀. 소개 페이지와 같은 선과 머리줄을 쓰고, 처음 온 사람이 소개와 설치로 갈 수 있게 한다. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { resolve } from "$app/paths";
  import { t } from "#lib/shared/i18n/index.js";

  type Props = { title: string; children: Snippet };
  let { title, children }: Props = $props();

  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

<div class={["document min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <div class={["mx-auto min-h-dvh max-w-3xl border-x border-surface-200-800"]}>
    <header class={["flex h-14 items-stretch border-b border-surface-950-50"]}>
      <a href={resolve("/")} class={["flex items-center gap-2 px-4 font-semibold", focusRing]}>
        <img src="/icons/icon.svg" alt="" width="24" height="24" class={["size-6"]} />
        {t("brand")}
      </a>
      <a
        href={`${resolve("/")}#install`}
        class={[
          "ms-auto flex items-center border-l border-surface-200-800 px-4 text-sm hover:bg-surface-100-900",
          focusRing,
        ]}
      >
        {t("nav.install")}
      </a>
    </header>
    <main class={["flex flex-col gap-5 px-6 py-10 leading-relaxed md:px-10 md:py-14"]}>
      <h1 class={["pb-2 text-3xl font-bold tracking-tight md:text-4xl"]}>{title}</h1>
      {@render children()}
    </main>
  </div>
</div>

<style>
  .document:lang(ko) {
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
</style>
