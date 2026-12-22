<!-- @component 읽는 페이지(지원, 개인정보처리방침, 라이선스)의 틀. 소개 페이지와 같은 선과 머리줄을 쓰고, 처음 온 사람이 소개와 설치로 갈 수 있게 한다. -->
<script lang="ts">
  import "../web.css";
  import type { Snippet } from "svelte";
  import { resolve } from "$app/paths";
  import { t } from "#lib/shared/i18n/index.js";

  type Props = { title: string; children: Snippet };
  let { title, children }: Props = $props();

  const focusRing = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";
</script>

<div class={["web min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <div class={["mx-auto min-h-dvh max-w-3xl border-line-hair md:border-x"]}>
    <header
      class={[
        "joint flex h-14 items-center justify-between border-b border-line-hair px-6 md:px-10",
      ]}
    >
      <a
        href={resolve("/")}
        class={["flex items-center gap-2 rounded-md font-semibold", focusRing]}
      >
        <img src="/icons/icon.svg" alt="" width="24" height="24" class={["size-6"]} />
        {t("brand")}
      </a>
      <a
        href={`${resolve("/")}#install`}
        class={[
          "flex h-8 items-center rounded-md border border-line-structure px-3 text-sm font-semibold hover:bg-plane",
          focusRing,
        ]}
      >
        {t("nav.install")}
      </a>
    </header>
    <main class={["flex flex-col gap-5 px-6 py-10 leading-relaxed md:px-10 md:py-14"]}>
      <h1 class={["pb-2 text-3xl font-semibold tracking-tight md:text-4xl"]}>{title}</h1>
      {@render children()}
    </main>
  </div>
</div>
