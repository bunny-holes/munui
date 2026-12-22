<!-- @component 소개 페이지. 처음 온 사람이 무엇을 하는 도구인지 첫 문장으로 알고, 만든 슬라이드를 보고, 그 자리에서 써 보고 설치하게 한다. 구역은 옅은 선으로 나누고 만나는 모서리에 작은 네모를 둔다. 쪽빛은 주 단추에만 쓴다. -->
<script lang="ts">
  import "../web.css";
  import { Tabs } from "@skeletonlabs/skeleton-svelte";
  import { resolve } from "$app/paths";
  import {
    defaultValues,
    iconSets,
    insertSize,
    svgSize,
    type DesignLook,
    type SetSamples,
  } from "#lib/entities/icon-set/index.js";
  import { locale, t, tOr } from "#lib/shared/i18n/index.js";
  import FeatureArt, { type FeatureArtName } from "./FeatureArt.view.svelte";
  import Glyph from "./Glyph.view.svelte";
  import HeroFigure from "./HeroFigure.view.svelte";
  import SlideSamples from "./SlideSamples.view.svelte";
  import StepIcon from "./StepIcon.view.svelte";
  import type { TrialInsert } from "./office-host.svelte.js";

  type Props = {
    /** 세트마다 같은 뜻의 견본 여섯. 받는 중이면 undefined이고, 그동안 빈 칸을 둔다. */
    samples?: Record<string, SetSamples>;
  };
  let { samples }: Props = $props();

  /** 견본에 펼치는 벌과 디자인. 여섯 뜻(집, 검색, 별, 하트, 설정, 사람)을 다 갖추고 결이 서로 다른 벌만 고른다. */
  const specimenSets: readonly { id: string; look: DesignLook }[] = [
    { id: "material-symbols", look: "line" },
    { id: "heroicons", look: "fill" },
    { id: "lucide", look: "line" },
    { id: "ph", look: "duotone" },
    { id: "carbon", look: "line" },
    { id: "tabler", look: "fill" },
    { id: "hugeicons", look: "line" },
    { id: "withicons-suite", look: "color" },
    { id: "iconoir", look: "line" },
    { id: "coolicons", look: "duotone" },
    { id: "teenyicons", look: "line" },
    { id: "pixelarticons", look: "line" },
  ];
  const specimens = $derived(
    specimenSets.flatMap(({ id, look }) => {
      const set = iconSets.find((item) => item.id === id);
      if (!set) return [];
      const values = {
        ...defaultValues(set),
        ...set.looks.find((entry) => entry.look === look)?.values,
      };
      // 이름 뒤 괄호의 설명은 뺀다. 옆의 그림이 말한다.
      const title = tOr(`setTitle.${id}`, set.title).replace(/\s*[(（].*[)）]$/, "");
      return [{ set, title, values, names: samples?.[id]?.names }];
    }),
  );

  const site = "https://munui.xiyo.dev";
  const repo = "https://github.com/bunny-holes/munui";
  /** GitHub 마크(Octicons `mark-github`, MIT). */
  const githubMark =
    "M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z";

  /** 설치·쓰는 법의 한 단계. 그림이 뜻을 말하고 글은 짧게, 누를 키나 리본 경로는 상자로 보인다. */
  type Step = {
    icon:
      | "terminal"
      | "content_copy"
      | "content_paste"
      | "keyboard_return"
      | "restart_alt"
      | "extension"
      | "add_box"
      | "search"
      | "ads_click";
    label: string;
    keys?: readonly string[];
    path?: readonly string[];
    hint?: string;
    /** 누를 단추를 실제 모양 그대로 작게 보인다. */
    press?: "copy";
  };
  // 단계 글은 언어가 바뀌면 다시 만든다(Office 표시 언어가 늦게 오는 작업창과 같은 판단을 쓴다).
  const platforms = $derived([
    {
      id: "windows",
      label: "Windows",
      steps: [
        {
          icon: "terminal",
          label: t("step.openPowerShell"),
          path: [t("step.start"), "PowerShell"],
        },
        { icon: "content_copy", label: t("step.copy"), press: "copy" },
        { icon: "content_paste", label: t("step.paste"), keys: ["Ctrl", "V"] },
        { icon: "keyboard_return", label: t("step.run"), keys: ["Enter"] },
        { icon: "restart_alt", label: t("step.restart"), hint: t("step.restartHint") },
      ],
      install: `irm ${site}/install.ps1 | iex`,
      remove: `irm ${site}/uninstall.ps1 | iex`,
    },
    {
      id: "mac",
      label: "Mac",
      steps: [
        { icon: "terminal", label: t("step.openTerminal"), hint: t("step.openTerminalHint") },
        { icon: "content_copy", label: t("step.copy"), press: "copy" },
        { icon: "content_paste", label: t("step.paste"), keys: ["⌘", "V"] },
        {
          icon: "keyboard_return",
          label: t("step.run"),
          keys: ["return"],
          hint: t("step.allowHint"),
        },
        { icon: "restart_alt", label: t("step.restart"), hint: t("step.restartHint") },
      ],
      install: `curl -fsSL ${site}/install.sh | sh`,
      remove: `curl -fsSL ${site}/install.sh | sh -s -- remove`,
    },
  ] as const satisfies readonly {
    id: string;
    label: string;
    steps: readonly Step[];
    install: string;
    remove: string;
  }[]);
  type Platform = "windows" | "mac";

  /** 지금 작업창에서 고를 수 있는 사진 제공처의 수. 키가 없거나 막힌 곳은 세지 않는다. */
  const photoSources = 11;

  const features = $derived<{ art: FeatureArtName; title: string; body: string }[]>([
    {
      art: "search",
      title: t("features.search"),
      body: t("features.searchBody", { sets: iconSets.length }),
    },
    {
      art: "photos",
      title: t("features.photos"),
      body: t("features.photosBody", { count: photoSources }),
    },
    { art: "look", title: t("features.look"), body: t("features.lookBody") },
    { art: "insert", title: t("features.insert"), body: t("features.insertBody") },
    { art: "edit", title: t("features.edit"), body: t("features.editBody") },
    { art: "fit", title: t("features.fit"), body: t("features.fitBody") },
  ]);

  const faq = $derived([
    { q: t("faq.free"), a: t("faq.freeAnswer") },
    { q: t("faq.company"), a: t("faq.companyAnswer") },
    { q: t("faq.private"), a: t("faq.privateAnswer") },
    { q: t("faq.standalone"), a: t("faq.standaloneAnswer") },
    { q: t("faq.internet"), a: t("faq.internetAnswer") },
    { q: t("faq.remove"), a: t("faq.removeAnswer") },
    { q: t("faq.which"), a: t("faq.whichAnswer") },
    { q: t("faq.broken"), a: t("faq.brokenAnswer") },
  ]);

  let platform = $state<Platform>("windows");
  const current = $derived(platforms.find((item) => item.id === platform)!);

  /*
   * PowerPoint에서 쓰는 단계. Windows는 설치가 등록한 공유 폴더에서 처음 한 번 추가해야 삽입 탭의 단추가 PowerPoint를 다시
   * 켜도 남는다. Mac은 추가 기능 목록에서 고른다.
   */
  const usage = $derived<readonly Step[]>([
    {
      icon: "extension",
      label: t("step.first"),
      path:
        platform === "windows"
          ? [
              t("ribbon.home"),
              t("ribbon.addIns"),
              t("ribbon.moreAddIns"),
              t("ribbon.sharedFolder"),
              t("brand"),
              t("ribbon.add"),
            ]
          : [t("ribbon.home"), t("ribbon.addIns"), t("brand")],
    },
    {
      icon: "add_box",
      label: t("step.after"),
      path: [t("ribbon.insert"), t("brand"), t("ribbon.icons")],
    },
    { icon: "search", label: t("step.find"), hint: t("step.findHint") },
    { icon: "ads_click", label: t("step.double"), hint: t("step.doubleHint") },
  ]);

  $effect(() => {
    // 처음 열 때 Mac이면 Mac 탭을 연다. 고른 뒤에는 건드리지 않는다.
    if (/Mac/.test(navigator.platform)) platform = "mac";
  });

  /** 방금 복사한 명령. 단추를 잠깐 체크로 바꾸고, 무엇을 복사했는지 토스트로 보인다. */
  let copied = $state<string | null>(null);
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  async function copy(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
    copied = text;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (copied = null), 2400);
  }

  /*
   * 체험하기: 끼운 작업창(/pane?try)이 넣기를 하면 그 SVG를 메시지로 보내고, 체험 슬라이드에 얹는다.
   * 같은 출처의 메시지만 받는다. SVG는 img의 data URL로 그려 스크립트가 돌지 않는다. 열두 개까지만 둔다.
   */
  /** scale: 아이콘 한 칸에 견준 그림 크기. 배경이 있으면 둘레만큼 커서 아이콘은 늘 같은 크기로 보인다. */
  type Placed = { id: number; src: string; scale: number };
  let placed = $state<Placed[]>([]);
  let placedId = 0;
  /** 체험 슬라이드의 사진. 한 장만 두고, 아이콘은 그 위에 놓인다. */
  let photo = $state<{ src: string; scale: number } | null>(null);
  const empty = $derived(placed.length === 0 && !photo);
  function clear(): void {
    placed = [];
    photo = null;
  }
  $effect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== location.origin) return;
      const data = event.data as TrialInsert | null;
      if (data?.type === "munui:photo" && /^https?:/.test(data.src)) {
        photo = { src: data.src, scale: data.scale };
        return;
      }
      if (data?.type !== "munui:insert" || typeof data.svg !== "string") return;
      const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.svg)}`;
      placed = [...placed, { id: placedId++, src, scale: svgSize(data.svg) / insertSize }].slice(
        -12,
      );
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });

  /** 숫자 띠. 세트 수는 목록에서 센다. */
  const stats = $derived([
    { value: "81,000+", label: t("stats.icons") },
    { value: String(iconSets.length), label: t("stats.sets") },
    { value: String(photoSources), label: t("stats.photos") },
    { value: t("stats.free"), label: t("stats.freeNote") },
  ]);

  const focusRing = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";
  /** 옅은 회색 글. */
  const soft = "text-surface-600-400";
  const primary = ["btn h-11 preset-filled-primary-600-400 px-5 font-semibold", focusRing];
  const secondary = [
    "btn h-11 preset-outlined-surface-200-800 bg-surface-50-950 px-5 font-semibold hover:bg-plane",
    focusRing,
  ];
  const links = $derived([
    { href: "#samples", label: t("nav.samples") },
    { href: "#features", label: t("nav.features") },
    { href: "#try", label: t("nav.try") },
    { href: "#faq", label: t("nav.faq") },
  ]);
  /** 좁은 화면의 차례. */
  let menu = $state<HTMLElement>();
  const footer = $derived([
    { href: resolve("/suggestions"), label: t("footer.suggest") },
    { href: resolve("/connect"), label: t("footer.connect") },
    { href: resolve("/support"), label: t("footer.support") },
    { href: resolve("/privacy"), label: t("footer.privacy") },
    { href: resolve("/license"), label: t("footer.license") },
  ]);
</script>

{#snippet head(id: string, title: string, note = "")}
  <div class={["flex flex-col gap-3 px-6 pt-16 pb-10 md:px-10 md:pt-24"]}>
    <h2 {id} class={["text-2xl font-semibold tracking-tight md:text-[2rem] md:leading-tight"]}>
      {title}
    </h2>
    {#if note}<p class={["max-w-2xl", soft]}>{note}</p>{/if}
  </div>
{/snippet}

{#snippet chips(items: readonly string[], kind: "key" | "path")}
  <span class={["flex flex-wrap items-center gap-1 text-xs font-semibold"]}>
    {#each items as item, index (item)}
      {#if kind === "path" && index > 0}<span aria-hidden="true" class={["text-surface-600-400"]}>
          ›
        </span>{/if}
      {#if kind === "key"}
        <kbd
          class={[
            "inline-flex h-6 min-w-6 items-center justify-center rounded border border-b-2 border-line-structure bg-surface-50-950 px-1.5 font-[inherit]",
          ]}
        >
          {item}
        </kbd>
      {:else}
        <span class={["inline-flex h-6 items-center rounded bg-plane px-1.5"]}>{item}</span>
      {/if}
    {/each}
  </span>
{/snippet}

{#snippet steps(list: readonly Step[], label: string)}
  <ol
    aria-label={label}
    class={[
      "grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line-hair bg-line-hair",
      list.length === 5 ? "md:grid-cols-5" : "md:grid-cols-4",
    ]}
  >
    {#each list as step, index (step.label)}
      <li
        class={["flex items-center gap-4 bg-surface-50-950 p-4 md:flex-col md:items-start md:p-5"]}
      >
        <span
          aria-hidden="true"
          class={["w-5 text-sm text-surface-600-400 tabular-nums md:w-auto"]}
        >
          {index + 1}
        </span>
        <StepIcon name={step.icon} />
        <span class={["flex flex-col gap-2"]}>
          <span class={["font-semibold"]}>{step.label}</span>
          {#if step.keys}{@render chips(step.keys, "key")}{/if}
          {#if step.path}{@render chips(step.path, "path")}{/if}
          {#if step.hint}<span class={["text-sm text-surface-600-400"]}>{step.hint}</span>{/if}
          {#if step.press === "copy"}
            <button
              type="button"
              aria-label={t("copy.command")}
              title={t("copy.tooltip")}
              class={["flex w-fit cursor-copy flex-col items-start gap-1", focusRing]}
              onclick={() => copy(current.install)}
            >
              {@render copyFace("small", copied === current.install)}
              <span class={["text-xs text-surface-600-400"]}>{t("copy.click")}</span>
            </button>
          {/if}
        </span>
      </li>
    {/each}
  </ol>
{/snippet}

{#snippet copyFace(size: "small" | "large", done = false)}
  <!-- 복사 단추의 얼굴. 명령 칸의 단추와 단계 칸의 그림이 같은 모양이라 어디를 누를지 바로 찾는다. -->
  <span
    class={[
      "inline-flex items-center gap-1.5 rounded-md border border-line-structure bg-surface-50-950 font-semibold",
      size === "small" ? "h-7 self-start px-2 text-xs" : "px-3 text-sm",
    ]}
  >
    <Glyph name={done ? "check" : "copy"} />
    {done ? t("copy.done") : t("copy.idle")}
  </span>
{/snippet}

{#snippet command(text: string, label: string)}
  <button
    type="button"
    aria-label={t("copy.label", { label })}
    title={t("copy.tooltip")}
    class={[
      "group flex w-full cursor-copy items-stretch gap-2 rounded-lg border border-line-hair bg-plane p-1.5 text-left hover:border-line-structure",
      focusRing,
    ]}
    onclick={() => copy(text)}
  >
    <code
      class={[
        "min-w-0 flex-1 bg-transparent px-3 py-2 text-sm break-all whitespace-pre-wrap text-surface-950-50",
      ]}
    >
      {text}
    </code>
    <span aria-hidden="true" class={["flex shrink-0"]}>
      {@render copyFace("large", copied === text)}
    </span>
  </button>
{/snippet}

<div
  role="status"
  class={["pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"]}
>
  {#if copied}
    <div
      class={[
        "flex max-w-full items-center gap-3 rounded-lg border border-success-700 bg-success-500 px-4 py-3 text-surface-950 shadow-lg",
      ]}
    >
      <Glyph name="check" />
      <span class={["shrink-0 font-semibold"]}>{t("copy.toast")}</span>
      <code class={["min-w-0 truncate bg-transparent text-sm text-surface-950"]}>{copied}</code>
    </div>
  {/if}
</div>

<div class={["landing web min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <div class={["mx-auto max-w-6xl border-line-hair xl:border-x"]}>
    <header
      class={[
        "sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-line-hair bg-surface-50-950/90 px-4 text-sm backdrop-blur-md md:px-10",
      ]}
    >
      <a
        href={resolve("/")}
        class={[
          "me-auto flex items-center gap-2 rounded-md text-base font-semibold whitespace-nowrap",
          focusRing,
        ]}
      >
        <img src="/icons/icon.svg" alt="" width="24" height="24" class={["size-6"]} />
        {t("brand")}
      </a>
      <nav aria-label={t("nav.label")} class={["flex items-center gap-1 whitespace-nowrap"]}>
        {#each links as link (link.href)}
          <a
            href={link.href}
            class={[
              "rounded-md px-3 py-1.5 transition-colors hover:text-surface-950-50",
              "max-md:hidden",
              soft,
              focusRing,
            ]}
          >
            {link.label}
          </a>
        {/each}
        <a
          href={repo}
          aria-label={t("nav.github")}
          title={t("nav.github")}
          class={[
            "flex size-9 items-center justify-center rounded-md transition-colors hover:text-surface-950-50",
            soft,
            focusRing,
          ]}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" class={["size-5 fill-current"]}>
            <path d={githubMark} />
          </svg>
        </a>
        <a
          href="#install"
          class={[
            "ms-1 btn btn-sm h-8 preset-outlined-surface-200-800 px-3 font-semibold hover:bg-plane",
            focusRing,
          ]}
        >
          {t("nav.install")}
        </a>
        <button
          type="button"
          popovertarget="nav-menu"
          aria-label={t("nav.menu")}
          class={["-me-2 flex size-9 items-center justify-center rounded-md md:hidden", focusRing]}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            class={["size-5 fill-none stroke-current stroke-[1.75]"]}
          >
            <path d="M4 8h16M4 16h16" />
          </svg>
        </button>
        <!-- 좁은 화면의 차례. 브라우저의 popover라 바깥을 누르거나 Esc를 누르면 닫힌다. -->
        <div
          id="nav-menu"
          popover="auto"
          bind:this={menu}
          class={[
            "nav-menu m-0 w-44 card border border-line-structure bg-surface-50-950 p-1.5 text-surface-950-50 shadow-xl",
          ]}
        >
          {#each links as link (link.href)}
            <a
              href={link.href}
              class={["block rounded-md px-3 py-2.5 hover:bg-plane", focusRing]}
              onclick={() => menu?.hidePopover()}
            >
              {link.label}
            </a>
          {/each}
        </div>
      </nav>
    </header>

    <main>
      <section aria-labelledby="intro" class={["joint border-b border-line-hair"]}>
        <div
          class={[
            "flex flex-col items-center gap-6 px-6 pt-16 pb-12 text-center md:pt-24 md:pb-16",
          ]}
        >
          <h1
            id="intro"
            class={[
              "max-w-4xl text-[2rem] leading-tight font-semibold tracking-tight text-balance md:text-[3.25rem] md:leading-[1.2]",
            ]}
          >
            {t("hero.lead")}
          </h1>
          <p class={["max-w-lg text-pretty md:text-lg [&:lang(en)]:max-w-2xl", soft]}>
            {t("hero.body")}
          </p>
          <div class={["flex flex-wrap justify-center gap-3 pt-2"]}>
            <a href="#install" class={primary}>{t("nav.install")}</a>
            <a href="#try" class={secondary}>{t("nav.try")}</a>
          </div>
        </div>
        <div class={["px-4 pb-12 md:px-10 md:pb-16"]}><HeroFigure /></div>
      </section>

      <section
        aria-label={t("stats.label")}
        class={[
          "joint grid grid-cols-2 gap-px border-b border-line-hair bg-line-hair lg:grid-cols-4",
        ]}
      >
        {#each stats as stat (stat.label)}
          <div class={["flex flex-col gap-1 bg-surface-50-950 px-6 py-8 md:px-10"]}>
            <p class={["text-2xl font-semibold tracking-tight whitespace-nowrap tabular-nums"]}>
              <span class={["stat"]}>{stat.value}</span>
            </p>
            <p class={["text-sm", soft]}>{stat.label}</p>
          </div>
        {/each}
      </section>

      <section
        id="samples"
        aria-labelledby="samples-title"
        class={["joint border-b border-line-hair"]}
      >
        {@render head("samples-title", t("samples.title"), t("samples.note"))}
        <SlideSamples />
      </section>

      <section
        id="features"
        aria-labelledby="features-title"
        class={["joint border-b border-line-hair"]}
      >
        {@render head("features-title", t("features.title"))}
        <ol
          class={[
            "grid gap-px border-t border-line-hair bg-line-hair sm:grid-cols-2 lg:grid-cols-3",
          ]}
        >
          {#each features as feature (feature.title)}
            <li class={["flex flex-col gap-2 bg-surface-50-950 p-6 pb-8 md:px-10 md:pt-10"]}>
              <FeatureArt name={feature.art} />
              <h3 class={["font-semibold"]}>{feature.title}</h3>
              <p class={["text-[0.9375rem] leading-relaxed", soft]}>{feature.body}</p>
            </li>
          {/each}
        </ol>
        <a
          href={resolve("/connect")}
          class={[
            "flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line-hair px-6 py-7 transition-colors hover:bg-plane md:px-10",
            "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent",
          ]}
        >
          <span class={["flex min-w-0 flex-col gap-1"]}>
            <strong class={["font-semibold"]}>{t("landing.connectTitle")}</strong>
            <span class={["text-[0.9375rem]", soft]}>{t("landing.connectBody")}</span>
          </span>
          <span class={["text-sm font-semibold whitespace-nowrap text-accent"]}>
            {t("landing.connectMore")}<span aria-hidden="true" class={["ps-1.5"]}>→</span>
          </span>
        </a>
      </section>

      <section id="try" aria-labelledby="try-title" class={["joint border-b border-line-hair"]}>
        {@render head("try-title", t("try.title"), t("try.note"))}
        <div
          class={[
            "dots grid gap-6 border-t border-line-hair p-4 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10 md:p-10",
          ]}
        >
          <div class={["flex flex-col justify-center gap-4"]}>
            <div
              class={[
                "relative aspect-video w-full overflow-hidden rounded-lg border border-line-structure bg-surface-50-950 shadow-sm",
              ]}
            >
              {#if photo}
                <img
                  src={photo.src}
                  alt=""
                  class={["absolute top-1/2 left-1/2 -translate-1/2 object-contain"]}
                  style:width={`${photo.scale}%`}
                  style:height={`${photo.scale}%`}
                />
              {/if}
              {#each placed as item, index (item.id)}
                <img
                  src={item.src}
                  alt=""
                  class={["absolute -translate-1/2 object-contain"]}
                  style:width={`${16 * item.scale}%`}
                  style:height={`${16 * item.scale}%`}
                  style:left={`${20 + (index % 4) * 20}%`}
                  style:top={`${20 + Math.floor((index % 12) / 4) * 28}%`}
                />
              {/each}
              {#if empty}
                <div
                  class={[
                    "absolute inset-0 flex flex-col items-center justify-center gap-3 text-surface-600-400",
                  ]}
                >
                  <StepIcon name="ads_click" />
                  <p class={["px-4 text-center text-sm"]}>
                    {t("try.empty")}
                  </p>
                </div>
              {/if}
            </div>
            <div class={["flex flex-wrap items-center justify-end gap-4 text-sm"]}>
              <a
                href={resolve("/pane")}
                target="_blank"
                class={["rounded font-semibold underline underline-offset-4", focusRing]}
              >
                {t("try.open")}
              </a>
              <button
                type="button"
                disabled={empty}
                class={[
                  "btn btn-sm h-9 shrink-0 preset-outlined-surface-200-800 bg-surface-50-950 px-4 font-semibold hover:bg-plane disabled:text-surface-500 disabled:opacity-100",
                  focusRing,
                ]}
                onclick={clear}
              >
                {t("try.clear")}
              </button>
            </div>
          </div>
          <iframe
            src={`/pane?try&lang=${encodeURIComponent(locale.wanted)}`}
            title={t("try.frame")}
            loading="lazy"
            allow="clipboard-write"
            class={[
              "h-[500px] w-full rounded-xl border border-line-structure bg-surface-50-950 shadow-sm md:h-[620px] md:w-[360px]",
            ]}
          ></iframe>
        </div>
      </section>

      <section
        id="specimen"
        aria-labelledby="specimen-title"
        class={["joint border-b border-line-hair"]}
      >
        {@render head(
          "specimen-title",
          t("specimen.title"),
          t("specimen.note", { count: specimens.length }),
        )}
        <ul class={["grid gap-px border-t border-line-hair bg-line-hair lg:grid-cols-2"]}>
          {#each specimens as { set, title, values, names } (set.id)}
            <li
              class={[
                "flex flex-col gap-3 bg-surface-50-950 px-6 py-4 sm:flex-row sm:items-center sm:gap-6 md:px-10",
              ]}
            >
              <span class={["text-sm font-semibold sm:w-36 sm:shrink-0"]}>{title}</span>
              <span aria-hidden="true" class={["grid flex-1 grid-cols-6 items-center"]}>
                {#each { length: 6 }, index (index)}
                  {const name = $derived(names?.[index])}
                  <span class={["flex h-9 items-center justify-center"]}>
                    {#if name}
                      <img
                        src={set.svgUrl(name, values)}
                        alt=""
                        loading="lazy"
                        class={["size-8 object-contain", !set.fixedColor && "dark:invert"]}
                      />
                    {/if}
                  </span>
                {/each}
              </span>
            </li>
          {/each}
        </ul>
      </section>

      <section
        id="install"
        aria-labelledby="install-title"
        class={["joint border-b border-line-hair"]}
      >
        {@render head("install-title", t("install.title"))}
        <Tabs
          value={platform}
          onValueChange={({ value }) => (platform = value as Platform)}
          class="flex flex-col gap-6 px-4 pb-16 md:px-10 md:pb-24"
        >
          <Tabs.List
            aria-label={t("install.os")}
            class="m-0 flex w-full gap-1 rounded-lg border-b-0 bg-plane p-1 sm:w-72"
          >
            {#each platforms as item (item.id)}
              <Tabs.Trigger
                value={item.id}
                class="btn btn-sm h-9 flex-1 border border-transparent font-semibold text-surface-600-400 outline-offset-2 hover:text-surface-950-50 focus-visible:outline-2 focus-visible:outline-accent aria-selected:border-line-structure aria-selected:bg-surface-50-950 aria-selected:text-surface-950-50 aria-selected:shadow-xs"
              >
                {item.label}
              </Tabs.Trigger>
            {/each}
          </Tabs.List>
          <Tabs.Content value={current.id} tabindex={-1} class="flex flex-col gap-6 outline-none">
            {#if current.id === "windows"}
              <!--
                실제 화면을 찍은 설치 영상(33초, 소리 없음). 눌러야 재생한다.
                다시 찍으면 static/install-windows.mp4와 멈춘 그림 install-windows.jpg를 함께 바꾼다.
              -->
              <figure
                class={["flex flex-col overflow-hidden rounded-xl border border-line-structure"]}
              >
                <video
                  controls
                  muted
                  playsinline
                  preload="none"
                  poster="/install-windows.jpg"
                  width="1280"
                  height="880"
                  aria-label={t("install.video")}
                  class={["block h-auto w-full"]}
                >
                  <source src="/install-windows.mp4" type="video/mp4" />
                </video>
                <figcaption class={["border-t border-line-hair px-4 py-2.5 text-sm"]}>
                  <span class={["text-surface-600-400"]}>{t("install.videoCaption")}</span>
                </figcaption>
              </figure>
            {/if}
            {@render steps(current.steps, t("install.steps", { os: current.label }))}
            {@render command(current.install, t("install.command", { os: current.label }))}
            <h3 class={["pt-6 font-semibold"]}>{t("install.usage")}</h3>
            {@render steps(usage, t("install.usageSteps"))}
          </Tabs.Content>
        </Tabs>
      </section>

      <section
        id="faq"
        aria-labelledby="faq-title"
        class={["joint grid border-b border-line-hair lg:grid-cols-[1fr_2fr]"]}
      >
        {@render head("faq-title", t("faq.title"))}
        <div class={["flex flex-col px-6 pb-12 md:px-10 lg:py-20 lg:ps-0"]}>
          {#each faq as item (item.q)}
            <details class={["group border-b border-line-hair last:border-b-0"]}>
              <summary
                class={[
                  "flex cursor-pointer list-none items-center justify-between gap-4 rounded py-4 font-medium [&::-webkit-details-marker]:hidden",
                  focusRing,
                ]}
              >
                {item.q}
                <span
                  aria-hidden="true"
                  class={[
                    "text-xl leading-none font-light transition-transform group-open:rotate-45",
                    soft,
                  ]}
                >
                  +
                </span>
              </summary>
              <p class={["pb-5 leading-relaxed", soft]}>{item.a}</p>
            </details>
          {/each}
        </div>
      </section>

      <section
        id="remove"
        aria-labelledby="remove-title"
        class={["joint grid border-b border-line-hair lg:grid-cols-[1fr_2fr]"]}
      >
        {@render head("remove-title", t("remove.title"), t("remove.after"))}
        <div class={["flex flex-col gap-6 px-6 pb-16 md:px-10 lg:py-24 lg:ps-0"]}>
          {#each platforms as item (item.id)}
            <div class={["flex flex-col gap-2"]}>
              <h3 class={["text-sm font-semibold"]}>{item.label}</h3>
              {@render command(item.remove, t("remove.command", { os: item.label }))}
            </div>
          {/each}
        </div>
      </section>
    </main>

    <footer class={["flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-8 text-sm md:px-10"]}>
      {#each footer as link (link.href)}
        <a
          href={link.href}
          class={["rounded transition-colors hover:text-surface-950-50", soft, focusRing]}
        >
          {link.label}
        </a>
      {/each}
      <a
        href={repo}
        class={[
          "flex items-center gap-2 rounded transition-colors hover:text-surface-950-50",
          soft,
          focusRing,
        ]}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" class={["size-4 shrink-0 fill-current"]}>
          <path d={githubMark} />
        </svg>
        GitHub
      </a>
    </footer>
  </div>
</div>

<style>
  /* 차례는 누른 단추의 아래 오른쪽에 붙는다. 앵커를 모르는 브라우저에서는 머리줄 아래에 둔다. */
  .nav-menu {
    inset: 3.75rem 1rem auto auto;
  }
  @supports (position-area: bottom) {
    .nav-menu {
      inset: auto;
      margin-block-start: 0.5rem;
      position-area: bottom span-left;
    }
  }
  /*
    쪽 안 링크(#features 같은 것)로 옮길 때 위에 붙은 머리줄(3.5rem) 아래에 멈춘다. 움직임 줄이기 설정이 없으면 부드럽게
    미끄러진다. 소개 페이지가 열려 있을 때만 문서에 건다.
  */
  :global(html:has(.landing)) {
    scroll-padding-block-start: 3.5rem;
  }
  @media (prefers-reduced-motion: no-preference) {
    :global(html:has(.landing)) {
      scroll-behavior: smooth;
    }
  }
</style>
