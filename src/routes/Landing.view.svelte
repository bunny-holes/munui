<!-- @component 소개 페이지. 처음 온 사람이 무엇을 하는 도구인지 첫 문장으로 알고, 만든 슬라이드를 보고, 그 자리에서 써 보고 설치하게 한다. 작업창과 같은 먹톤의 선과 면에 쪽빛은 주 단추에만 쓴다. -->
<script lang="ts">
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
  import Glyph from "./Glyph.view.svelte";
  import HeroMotion from "./HeroMotion.view.svelte";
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

  const features = $derived([
    { title: t("features.search"), body: t("features.searchBody", { sets: iconSets.length }) },
    { title: t("features.photos"), body: t("features.photosBody", { count: photoSources }) },
    { title: t("features.look"), body: t("features.lookBody") },
    { title: t("features.insert"), body: t("features.insertBody") },
    { title: t("features.edit"), body: t("features.editBody") },
    { title: t("features.fit"), body: t("features.fitBody") },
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

  function onTabKey(event: KeyboardEvent): void {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = platforms.findIndex((item) => item.id === platform);
    const next = platforms[(index + step + platforms.length) % platforms.length];
    platform = next.id;
    document.getElementById(`tab-${next.id}`)?.focus();
  }

  /** 숫자 띠. 세트 수는 목록에서 센다. */
  const stats = $derived([
    { value: "81,000+", label: t("stats.icons") },
    { value: String(iconSets.length), label: t("stats.sets") },
    { value: String(photoSources), label: t("stats.photos") },
    { value: t("stats.free"), label: t("stats.freeNote") },
  ]);
  /** 세트 이름 띠. 스크롤하면 옆으로 흐른다. 끊김 없이 이어지게 두 번 잇는다. */
  const setNames = $derived(iconSets.map((set) => tOr(`setTitle.${set.id}`, set.title)));

  /** 첫 화면의 포인터 빛: 포인터 자리를 CSS 변수로 넘기면 그 둘레의 격자만 짙어진다. 장식이라 키보드와 상관없다. */
  function onHeroPointer(event: PointerEvent): void {
    const hero = event.currentTarget as HTMLElement;
    const box = hero.getBoundingClientRect();
    hero.style.setProperty("--mx", `${event.clientX - box.left}px`);
    hero.style.setProperty("--my", `${event.clientY - box.top}px`);
  }

  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

{#snippet head(no: string, id: string, title: string)}
  <!-- 구역 머리: 번호와 큰 제목, 그 아래 스크롤에 따라 그어지는 먹선. -->
  <div class={["flex items-end gap-4 px-6 pt-12 pb-6 md:px-10 md:pt-20"]}>
    <span
      aria-hidden="true"
      class={["shrink-0 pb-1 font-mono text-sm text-surface-700-300 tabular-nums"]}
    >
      {no}
    </span>
    <h2 {id} class={["text-3xl font-bold tracking-tight md:text-5xl"]}>{title}</h2>
  </div>
  <div aria-hidden="true" class={["rule h-px bg-surface-950-50"]}></div>
{/snippet}

{#snippet chips(items: readonly string[], kind: "key" | "path")}
  <span class={["flex flex-wrap items-center gap-1 text-xs font-semibold"]}>
    {#each items as item, index (item)}
      {#if kind === "path" && index > 0}<span aria-hidden="true" class={["text-surface-700-300"]}>
          ›
        </span>{/if}
      {#if kind === "key"}
        <kbd
          class={[
            "inline-flex h-6 min-w-6 items-center justify-center border border-b-2 border-surface-950-50 px-1.5 font-[inherit]",
          ]}
        >
          {item}
        </kbd>
      {:else}
        <span class={["inline-flex h-6 items-center bg-surface-200-800 px-1.5"]}>{item}</span>
      {/if}
    {/each}
  </span>
{/snippet}

{#snippet steps(list: readonly Step[], label: string)}
  <ol
    aria-label={label}
    class={[
      "grid grid-cols-1 gap-px border border-surface-200-800 bg-surface-200-800",
      list.length === 5 ? "md:grid-cols-5" : "md:grid-cols-4",
    ]}
  >
    {#each list as step, index (step.label)}
      <li
        class={["flex items-center gap-4 bg-surface-50-950 p-4 md:flex-col md:items-start md:p-5"]}
      >
        <span
          aria-hidden="true"
          class={["w-5 text-sm text-surface-700-300 tabular-nums md:w-auto"]}
        >
          0{index + 1}
        </span>
        <StepIcon name={step.icon} />
        <span class={["flex flex-col gap-2"]}>
          <span class={["font-semibold"]}>{step.label}</span>
          {#if step.keys}{@render chips(step.keys, "key")}{/if}
          {#if step.path}{@render chips(step.path, "path")}{/if}
          {#if step.hint}<span class={["text-sm text-surface-700-300"]}>{step.hint}</span>{/if}
          {#if step.press === "copy"}
            <button
              type="button"
              aria-label={t("copy.command")}
              title={t("copy.tooltip")}
              class={["flex w-fit cursor-copy flex-col items-start gap-1", focusRing]}
              onclick={() => copy(current.install)}
            >
              {@render copyFace("small", copied === current.install)}
              <span class={["text-xs text-surface-700-300"]}>{t("copy.click")}</span>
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
      "inline-flex items-center gap-1.5 bg-surface-950-50 font-semibold text-surface-50-950",
      size === "small" ? "h-7 self-start px-2 text-xs" : "px-4 text-sm",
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
      "group flex w-full cursor-copy items-stretch border border-surface-950-50 bg-surface-950-50 text-left text-surface-50-950",
      focusRing,
    ]}
    onclick={() => copy(text)}
  >
    <code
      class={[
        "min-w-0 flex-1 bg-transparent px-4 py-3 text-sm break-all whitespace-pre-wrap text-surface-50-950",
      ]}
    >
      {text}
    </code>
    <span
      aria-hidden="true"
      class={["flex shrink-0 border-l border-surface-50-950/30 group-hover:bg-surface-800-200"]}
    >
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
        "flex max-w-full items-center gap-3 border border-success-700 bg-success-500 px-4 py-3 text-surface-950 shadow-lg",
      ]}
    >
      <Glyph name="check" />
      <span class={["shrink-0 font-semibold"]}>{t("copy.toast")}</span>
      <code class={["min-w-0 truncate bg-transparent text-sm text-surface-950"]}>{copied}</code>
    </div>
  {/if}
</div>

<div class={["landing min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <div class={["mx-auto max-w-6xl border-x border-surface-200-800"]}>
    <header
      class={[
        "sticky top-0 z-40 flex h-14 items-stretch border-b border-surface-950-50 bg-surface-50-950/90 backdrop-blur-md",
      ]}
    >
      <!-- 읽은 만큼 차는 먹선. 장식이라 낭독하지 않는다. -->
      <div
        aria-hidden="true"
        class={["progress absolute inset-x-0 -bottom-px h-0.5 bg-surface-950-50"]}
      ></div>
      <a
        href={resolve("/")}
        class={["flex items-center gap-2 px-3 font-semibold whitespace-nowrap sm:px-4", focusRing]}
      >
        <img src="/icons/icon.svg" alt="" width="24" height="24" class={["size-6"]} />
        {t("brand")}
      </a>
      <nav
        aria-label={t("nav.label")}
        class={["ms-auto flex items-stretch text-sm whitespace-nowrap"]}
      >
        <a
          href="#samples"
          class={[
            "hidden items-center border-l border-surface-200-800 px-4 hover:bg-surface-100-900 sm:flex",
            focusRing,
          ]}
        >
          {t("nav.samples")}
        </a>
        <a
          href="#features"
          class={[
            "hidden items-center border-l border-surface-200-800 px-4 hover:bg-surface-100-900 md:flex",
            focusRing,
          ]}
        >
          {t("nav.features")}
        </a>
        <a
          href="#try"
          class={[
            "flex items-center border-l border-surface-200-800 px-3 hover:bg-surface-100-900 sm:px-4",
            focusRing,
          ]}
        >
          {t("nav.try")}
        </a>
        <a
          href="#install"
          class={[
            "flex items-center border-l border-surface-200-800 px-3 hover:bg-surface-100-900 sm:px-4",
            focusRing,
          ]}
        >
          {t("nav.install")}
        </a>
        <a
          href="#faq"
          class={[
            "hidden sm:flex items-center border-l border-surface-200-800 px-4 hover:bg-surface-100-900",
            focusRing,
          ]}
        >
          {t("nav.faq")}
        </a>
        <a
          href={repo}
          aria-label={t("nav.github")}
          title={t("nav.github")}
          class={[
            "flex w-14 items-center justify-center border-l border-surface-200-800 hover:bg-surface-100-900",
            focusRing,
          ]}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" class={["size-5 fill-current"]}>
            <path d={githubMark} />
          </svg>
        </a>
      </nav>
    </header>

    <main>
      <section
        aria-labelledby="intro"
        class={[
          "hero relative isolate grid overflow-clip border-b border-surface-950-50 lg:min-h-[calc(100dvh-3.5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
        ]}
        onpointermove={onHeroPointer}
      >
        <!-- 뒤 층: 제도판 격자, 포인터 둘레만 짙어지는 격자, 큰 윤곽 글자. 스크롤하면 층마다 다른 빠르기로 처진다. -->
        <div
          aria-hidden="true"
          class={["grid-plane absolute inset-x-0 -top-px -bottom-[40%] -z-10"]}
        ></div>
        <div
          aria-hidden="true"
          class={["grid-hot absolute inset-x-0 -top-px -bottom-[40%] -z-10"]}
        ></div>
        <div
          aria-hidden="true"
          class={["hero-word absolute -right-[0.04em] -bottom-[0.2em] -z-10"]}
        >
          {t("brand")}
        </div>
        <div
          aria-hidden="true"
          class={["marks pointer-events-none absolute inset-3 -z-10 md:inset-5"]}
        >
          <i></i><i></i><i></i><i></i>
        </div>

        <div class={["hero-copy flex flex-col justify-center gap-10 p-6 md:p-10"]}>
          <div class={["flex flex-col gap-5"]}>
            <div
              aria-hidden="true"
              class={[
                "lift flex items-center gap-3 font-mono text-xs tracking-widest text-surface-700-300 uppercase",
              ]}
              style:--d="0ms"
            >
              <span class={["h-px w-8 bg-surface-950-50 max-sm:hidden"]}></span>PowerPoint · Icons +
              Photos
            </div>
            <h1 id="intro" class={["ink-title text-6xl font-black tracking-tighter md:text-8xl"]}>
              {t("brand")}
            </h1>
            <p
              class={["lift max-w-md text-2xl leading-snug font-semibold md:text-3xl"]}
              style:--d="420ms"
            >
              {t("hero.lead")}
            </p>
            <p class={["lift max-w-md text-surface-700-300"]} style:--d="540ms">
              {t("hero.body")}
            </p>
          </div>
          <div class={["lift flex flex-wrap items-stretch"]} style:--d="660ms">
            <a
              href="#install"
              class={[
                "cta group flex h-12 items-center gap-3 border border-accent bg-accent px-4 font-semibold sm:px-6 text-on-tone",
                focusRing,
              ]}
            >
              {t("nav.install")}<span aria-hidden="true" class={["arrow"]}>→</span>
            </a>
            <a
              href="#try"
              class={[
                "wipe flex h-12 items-center border border-l-0 border-surface-950-50 px-4 sm:px-6",
                focusRing,
              ]}
            >
              {t("nav.try")}
            </a>
          </div>
        </div>
        <div
          class={[
            "flex flex-col justify-center border-t border-surface-950-50 bg-surface-50-950/70 p-6 backdrop-blur-[2px] md:p-10 lg:border-t-0 lg:border-l",
          ]}
        >
          <div class={["hero-figure"]}>
            <HeroMotion />
          </div>
        </div>
      </section>

      <section
        aria-label={t("stats.label")}
        class={[
          "grid grid-cols-2 gap-px border-b border-surface-950-50 bg-surface-200-800 lg:grid-cols-4",
        ]}
      >
        {#each stats as stat (stat.label)}
          <!-- 숫자는 칸 너비에 맞춰 작아진다(17cqi). "81,000+"처럼 긴 값도 칸 안에 든다. -->
          <div class={["@container flex flex-col gap-2 bg-surface-50-950 p-6 md:p-10"]}>
            <p
              class={[
                "overflow-clip text-[clamp(1.25rem,17cqi,3rem)] leading-tight font-black tracking-tighter whitespace-nowrap tabular-nums",
              ]}
            >
              <span class={["stat block"]}>{stat.value}</span>
            </p>
            <p class={["text-sm text-surface-700-300"]}>{stat.label}</p>
          </div>
        {/each}
      </section>

      <div
        aria-hidden="true"
        class={[
          "overflow-clip border-b border-surface-950-50 bg-surface-950-50 py-5 text-surface-50-950",
        ]}
      >
        <div
          class={[
            "ticker flex w-max gap-10 text-3xl font-bold tracking-tight whitespace-nowrap md:text-5xl",
          ]}
        >
          {#each [0, 1] as copy (copy)}
            {#each setNames as name (name)}
              <span class={["flex items-center gap-10"]}>
                {name}<span class={["inline-block size-2 bg-surface-50-950"]}></span>
              </span>
            {/each}
          {/each}
        </div>
      </div>

      <section
        id="samples"
        aria-labelledby="samples-title"
        class={["border-b border-surface-950-50"]}
      >
        {@render head("01", "samples-title", t("samples.title"))}
        <p class={["px-6 py-5 text-surface-700-300 md:px-10"]}>{t("samples.note")}</p>
        <SlideSamples />
      </section>

      <section
        id="features"
        aria-labelledby="features-title"
        class={["border-b border-surface-950-50"]}
      >
        {@render head("02", "features-title", t("features.title"))}
        <ol class={["grid gap-px bg-surface-200-800 sm:grid-cols-2 lg:grid-cols-3"]}>
          {#each features as feature, index (feature.title)}
            <li
              class={["feature relative isolate flex flex-col gap-3 bg-surface-50-950 p-6 md:p-8"]}
              style:--i={index}
            >
              <div
                aria-hidden="true"
                class={["feature-no mb-8 text-6xl font-black tracking-tighter tabular-nums"]}
              >
                0{index + 1}
              </div>
              <h3 class={["text-xl font-bold"]}>{feature.title}</h3>
              <p class={["text-surface-700-300"]}>{feature.body}</p>
            </li>
          {/each}
        </ol>
        <a
          href={resolve("/connect")}
          class={[
            "cta flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-surface-950-50 p-6 hover:bg-surface-100-900 md:px-8",
            focusRing,
          ]}
        >
          <span class={["flex min-w-0 flex-col gap-1"]}>
            <strong class={["text-xl font-bold"]}>{t("landing.connectTitle")}</strong>
            <span class={["text-surface-700-300"]}>{t("landing.connectBody")}</span>
          </span>
          <span class={["font-semibold whitespace-nowrap"]}>
            {t("landing.connectMore")}<span aria-hidden="true" class={["arrow ps-2"]}>→</span>
          </span>
        </a>
      </section>

      <section id="try" aria-labelledby="try-title" class={["border-b border-surface-950-50"]}>
        {@render head("03", "try-title", t("try.title"))}
        <div class={["rise grid gap-px bg-surface-200-800 md:grid-cols-[minmax(0,1fr)_auto]"]}>
          <div class={["flex flex-col justify-center gap-4 bg-surface-100-900 p-3 md:p-10"]}>
            <div
              class={[
                "relative aspect-video w-full overflow-hidden border border-surface-300-700 bg-surface-50-950",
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
                    "absolute inset-0 flex flex-col items-center justify-center gap-3 text-surface-700-300",
                  ]}
                >
                  <StepIcon name="ads_click" />
                  <p class={["px-4 text-center text-sm"]}>
                    {t("try.empty")}
                  </p>
                </div>
              {/if}
            </div>
            <div
              class={[
                "flex flex-wrap items-center justify-between gap-4 text-sm text-surface-700-300",
              ]}
            >
              <p class={["min-w-0 flex-1"]}>{t("try.note")}</p>
              <a
                href={resolve("/pane")}
                target="_blank"
                class={[
                  "font-semibold text-surface-950-50 underline underline-offset-4",
                  focusRing,
                ]}
              >
                {t("try.open")}
              </a>
              <button
                type="button"
                disabled={empty}
                class={[
                  "h-9 shrink-0 border border-surface-950-50 px-4 font-semibold text-surface-950-50 hover:bg-surface-200-800 disabled:opacity-40",
                  focusRing,
                ]}
                onclick={clear}
              >
                {t("try.clear")}
              </button>
            </div>
          </div>
          <div class={["flex justify-center bg-surface-50-950 p-3 md:p-10"]}>
            <iframe
              src={`/pane?try&lang=${encodeURIComponent(locale.wanted)}`}
              title={t("try.frame")}
              loading="lazy"
              allow="clipboard-write"
              class={["h-[500px] w-full border border-surface-950-50 md:h-[640px] md:w-[360px]"]}
            ></iframe>
          </div>
        </div>
      </section>

      <section
        id="specimen"
        aria-labelledby="specimen-title"
        class={["border-b border-surface-950-50"]}
      >
        {@render head("04", "specimen-title", t("specimen.title"))}
        <p class={["px-6 py-5 text-surface-700-300 md:px-10"]}>
          {t("specimen.note", { count: specimens.length })}
        </p>
        <ul
          class={["grid gap-px border-t border-surface-200-800 bg-surface-200-800 lg:grid-cols-2"]}
        >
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
        class={["border-b border-surface-950-50"]}
      >
        {@render head("05", "install-title", t("install.title"))}
        <div class={["flex flex-col gap-4 p-6 md:p-10"]}>
          <div
            role="tablist"
            aria-label={t("install.os")}
            class={["flex border border-surface-950-50"]}
          >
            {#each platforms as item (item.id)}
              <button
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={platform === item.id}
                aria-controls="install-panel"
                tabindex={platform === item.id ? 0 : -1}
                class={[
                  "h-11 flex-1 font-semibold not-first:border-l not-first:border-surface-950-50",
                  platform === item.id
                    ? "bg-surface-950-50 text-surface-50-950"
                    : "hover:bg-surface-100-900",
                  focusRing,
                ]}
                onclick={() => (platform = item.id)}
                onkeydown={onTabKey}
              >
                {item.label}
              </button>
            {/each}
          </div>
          <div
            id="install-panel"
            role="tabpanel"
            aria-labelledby={`tab-${current.id}`}
            class={["rise flex flex-col gap-6"]}
          >
            {#if current.id === "windows"}
              <!--
                실제 화면을 찍은 설치 영상(33초, 소리 없음). 눌러야 재생한다.
                다시 찍으면 static/install-windows.mp4와 멈춘 그림 install-windows.jpg를 함께 바꾼다.
              -->
              <figure class={["flex flex-col border border-surface-950-50"]}>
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
                <figcaption class={["border-t border-surface-950-50 px-4 py-2 text-sm"]}>
                  <span class={["text-surface-700-300"]}>{t("install.videoCaption")}</span>
                </figcaption>
              </figure>
            {/if}
            {@render steps(current.steps, t("install.steps", { os: current.label }))}
            {@render command(current.install, t("install.command", { os: current.label }))}
            <h3 class={["pt-4 font-semibold"]}>{t("install.usage")}</h3>
            {@render steps(usage, t("install.usageSteps"))}
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-title" class={["border-b border-surface-950-50"]}>
        {@render head("06", "faq-title", t("faq.title"))}
        <div class={["flex flex-col"]}>
          {#each faq as item (item.q)}
            <details
              name="faq"
              class={["rise group border-b border-surface-200-800 last:border-b-0"]}
            >
              <summary
                class={[
                  "flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 font-semibold hover:bg-surface-100-900 md:px-10 [&::-webkit-details-marker]:hidden",
                  focusRing,
                ]}
              >
                {item.q}
                <span aria-hidden="true" class={["text-xl leading-none group-open:rotate-45"]}>
                  +
                </span>
              </summary>
              <p class={["px-6 pb-5 text-surface-700-300 md:px-10"]}>{item.a}</p>
            </details>
          {/each}
        </div>
      </section>

      <section id="remove" aria-labelledby="remove-title">
        {@render head("07", "remove-title", t("remove.title"))}
        <div class={["rise flex flex-col gap-6 p-6 md:p-10"]}>
          {#each platforms as item (item.id)}
            <div class={["flex flex-col gap-2"]}>
              <h3 class={["font-semibold"]}>{item.label}</h3>
              {@render command(item.remove, t("remove.command", { os: item.label }))}
            </div>
          {/each}
          <p class={["text-sm text-surface-700-300"]}>{t("remove.after")}</p>
        </div>
      </section>
    </main>

    <footer class={["grid border-t border-surface-950-50 text-sm sm:grid-cols-3 lg:grid-cols-6"]}>
      <a
        href={resolve("/suggestions")}
        class={["flex h-12 items-center px-6 hover:bg-surface-100-900", focusRing]}
      >
        {t("footer.suggest")}
      </a>
      <a
        href={resolve("/connect")}
        class={[
          "flex h-12 items-center border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
          focusRing,
        ]}
      >
        {t("footer.connect")}
      </a>
      <a
        href={resolve("/support")}
        class={[
          "flex h-12 items-center border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
          focusRing,
        ]}
      >
        {t("footer.support")}
      </a>
      <a
        href={resolve("/privacy")}
        class={[
          "flex h-12 items-center border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
          focusRing,
        ]}
      >
        {t("footer.privacy")}
      </a>
      <a
        href={resolve("/license")}
        class={[
          "flex h-12 items-center border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
          focusRing,
        ]}
      >
        {t("footer.license")}
      </a>
      <a
        href={repo}
        class={[
          "flex h-12 items-center gap-2 border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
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
  /*
    먹톤의 선과 면만으로 깊이를 낸다. 모든 움직임은 장식이라 움직임 줄이기 설정이 없을 때만 붙고, 스크롤 연동은
    animation-timeline을 지원하는 브라우저에서만 돈다(지원하지 않으면 대체 코드 없이 정적인 마지막 모습).
    스크롤 연동 규칙은 longhand로 적는다. 이름 없는 animation 축약형은 빌드의 CSS 압축이 none으로 줄인다.
  */
  /*
    쪽 안 링크(#features 같은 것)로 옮길 때 위에 붙은 머리줄(3.5rem) 아래에 멈춘다. 움직임 줄이기 설정이 없으면 부드럽게
    미끄러진다. 소개 페이지가 열려 있을 때만 문서에 건다.
  */
  :global(html:has(.landing)) {
    scroll-padding-block-start: 3.5rem;
  }
  /* 한국어는 낱말 가운데에서 줄을 바꾸지 않는다. 일본어는 띄어 쓰지 않으므로 그대로 둔다. */
  .landing:lang(ko) {
    word-break: keep-all;
    overflow-wrap: anywhere;
  }
  @media (prefers-reduced-motion: no-preference) {
    :global(html:has(.landing)) {
      scroll-behavior: smooth;
    }
  }

  @property --spot {
    syntax: "<length>";
    inherits: true;
    initial-value: 0px;
  }

  section,
  header {
    --ink: light-dark(var(--color-surface-950), var(--color-surface-50));
    --paper: light-dark(var(--color-surface-50), var(--color-surface-950));
    --line: light-dark(var(--color-surface-200), var(--color-surface-800));
    --line-strong: light-dark(var(--color-surface-300), var(--color-surface-700));
  }

  /* 첫 화면 뒤 층: 40px 잔눈과 200px 굵은눈의 제도판. 아래로 갈수록 옅어진다. */
  .grid-plane,
  .grid-hot {
    pointer-events: none;
    background-image:
      linear-gradient(to right, var(--grid-major) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-major) 1px, transparent 1px),
      linear-gradient(to right, var(--grid-minor) 1px, transparent 1px),
      linear-gradient(to bottom, var(--grid-minor) 1px, transparent 1px);
    background-size:
      200px 200px,
      200px 200px,
      40px 40px,
      40px 40px;
    background-position: -1px -1px;
  }
  .grid-plane {
    --grid-major: var(--line-strong);
    --grid-minor: var(--line);
    opacity: 0.5;
    mask-image: linear-gradient(to bottom, black 40%, transparent 85%);
  }
  /* 포인터 둘레만 먹선으로 짙어지는 같은 격자. */
  .grid-hot {
    --grid-major: var(--ink);
    --grid-minor: var(--line-strong);
    mask-image: radial-gradient(
      circle at var(--mx, 50%) var(--my, 50%),
      black 0,
      transparent var(--spot)
    );
    transition: --spot 0.4s ease-out;
  }
  @media (hover: hover) {
    .hero:hover .grid-hot {
      --spot: 220px;
    }
  }

  /* 큰 윤곽 글자. 선만 있고 면은 비어 있다. */
  .hero-word {
    font-size: min(34vw, 26rem);
    font-weight: 900;
    line-height: 1;
    letter-spacing: -0.06em;
    color: transparent;
    -webkit-text-stroke: 1px var(--line-strong);
    user-select: none;
    pointer-events: none;
  }

  /* 네 귀퉁이의 맞춤표(+). */
  .marks i {
    position: absolute;
    inline-size: 14px;
    block-size: 14px;
    background:
      linear-gradient(var(--ink), var(--ink)) center / 1px 100% no-repeat,
      linear-gradient(var(--ink), var(--ink)) center / 100% 1px no-repeat;
  }
  .marks i:nth-child(1) {
    inset-block-start: 0;
    inset-inline-start: 0;
  }
  .marks i:nth-child(2) {
    inset-block-start: 0;
    inset-inline-end: 0;
  }
  .marks i:nth-child(3) {
    inset-block-end: 0;
    inset-inline-start: 0;
  }
  .marks i:nth-child(4) {
    inset-block-end: 0;
    inset-inline-end: 0;
  }

  /* 단추: 주 단추는 화살표가 밀리고, 다른 단추는 먹 면이 왼쪽에서 차오른다. */
  .wipe {
    position: relative;
    isolation: isolate;
    transition: color 0.25s;
  }
  .wipe::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--ink);
    transform: scaleX(0);
    transform-origin: left;
  }
  .wipe:hover {
    color: var(--paper);
  }
  .wipe:hover::before {
    transform: scaleX(1);
  }

  /* 하는 일 칸: 올리면 먹 면이 아래에서 차오르고 글이 종이색으로 뒤집힌다. 번호는 윤곽만 있다. */
  .feature::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--ink);
    transform: scaleY(0);
    transform-origin: bottom;
  }
  .feature-no {
    color: transparent;
    -webkit-text-stroke: 1px var(--ink);
  }
  .feature h3,
  .feature p,
  .feature-no {
    transition: color 0.3s;
  }
  .feature:hover::before {
    transform: scaleY(1);
  }
  .feature:hover h3,
  .feature:hover p {
    color: var(--paper);
  }
  .feature:hover .feature-no {
    -webkit-text-stroke-color: var(--paper);
  }

  .rule {
    transform-origin: left;
  }

  @media (prefers-reduced-motion: no-preference) {
    .wipe::before,
    .feature::before {
      transition: transform 0.45s cubic-bezier(0.7, 0, 0.2, 1);
    }
    .arrow {
      display: inline-block;
      transition: translate 0.3s cubic-bezier(0.7, 0, 0.2, 1);
    }
    .cta:hover .arrow {
      translate: 6px 0;
    }

    /* 처음 열 때: 제목이 선을 긋듯 왼쪽부터 열리고, 나머지가 차례로 떠오른다. */
    .ink-title {
      animation-name: draw;
      animation-duration: 0.9s;
      animation-timing-function: cubic-bezier(0.7, 0, 0.2, 1);
      animation-fill-mode: both;
      animation-delay: 0.1s;
    }
    .lift {
      animation-name: lift;
      animation-duration: 0.7s;
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.2, 1);
      animation-fill-mode: both;
      animation-delay: var(--d, 0ms);
    }
    @keyframes draw {
      from {
        clip-path: inset(0 100% 0 0);
      }
      to {
        clip-path: inset(0 0 0 0);
      }
    }
    @keyframes lift {
      from {
        opacity: 0;
        translate: 0 1.25rem;
      }
    }

    @supports (animation-timeline: scroll()) {
      .progress {
        transform-origin: left;
        animation-name: grow-x;
        animation-timing-function: linear;
        animation-fill-mode: both;
        animation-timeline: scroll(root);
      }
    }

    @supports ((animation-timeline: view()) and (animation-range: entry)) {
      /* 패럴랙스: 첫 화면 한 높이를 스크롤하는 동안 뒤 층일수록 덜 올라가고(깊고), 그림은 더 빨리 올라간다(가깝다). */
      .grid-plane,
      .grid-hot,
      .hero-word,
      .hero-figure,
      .hero-copy {
        animation-timing-function: linear;
        animation-fill-mode: both;
        animation-timeline: scroll(root);
        animation-range: 0 100vh;
      }
      .grid-plane,
      .grid-hot {
        animation-name: sink-a;
      }
      .hero-word {
        animation-name: sink-b;
      }
      .hero-figure {
        animation-name: rise-a;
      }
      .hero-copy {
        animation-name: fade-up;
      }

      /* 숫자는 칸 아래에서 밀려 올라오고, 세트 이름 띠는 화면을 지나는 동안 옆으로 흐른다. */
      .stat {
        animation-name: from-below;
        animation-timing-function: cubic-bezier(0.2, 0.7, 0.2, 1);
        animation-fill-mode: both;
        animation-timeline: view();
        animation-range: entry 20% cover 35%;
      }
      .ticker {
        animation-name: slide-x;
        animation-timing-function: linear;
        animation-fill-mode: both;
        animation-timeline: view();
        animation-range: cover;
      }

      /* 구역 머리의 선이 그어지고, 하는 일 칸이 차례로 열리고, 본문이 떠오른다. */
      .rule {
        animation-name: grow-x;
        animation-timing-function: cubic-bezier(0.7, 0, 0.2, 1);
        animation-fill-mode: both;
        animation-timeline: view();
        animation-range: entry 0% cover 30%;
      }
      .feature {
        animation-name: open-down;
        animation-timing-function: cubic-bezier(0.7, 0, 0.2, 1);
        animation-fill-mode: both;
        animation-timeline: view();
        animation-range: entry calc(10% + var(--i) * 12%) cover calc(30% + var(--i) * 6%);
      }
      .rise {
        animation-name: lift;
        animation-timing-function: cubic-bezier(0.2, 0.7, 0.2, 1);
        animation-fill-mode: both;
        animation-timeline: view();
        animation-range: entry 0% entry 60%;
      }

      @keyframes sink-a {
        to {
          translate: 0 20vh;
        }
      }
      @keyframes sink-b {
        to {
          translate: 0 34vh;
        }
      }
      @keyframes rise-a {
        to {
          translate: 0 -8vh;
        }
      }
      @keyframes fade-up {
        to {
          translate: 0 6vh;
          opacity: 0.25;
        }
      }
      @keyframes from-below {
        from {
          translate: 0 100%;
        }
      }
      @keyframes slide-x {
        from {
          translate: 0 0;
        }
        to {
          translate: -50% 0;
        }
      }
      @keyframes open-down {
        from {
          clip-path: inset(0 0 100% 0);
        }
        to {
          clip-path: inset(0 0 0 0);
        }
      }
    }
  }

  @keyframes grow-x {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }
</style>
