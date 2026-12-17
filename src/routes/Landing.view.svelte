<!-- @component 소개 페이지. 작업창과 같은 먹톤의 선과 면 격자로, 작업창을 쓰는 움직이는 그림, 하는 일, 체험하기, 설치하기, 자주 묻는 것을 한 장에 둔다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { insertSize, svgSize } from "#lib/entities/icon-set/index.js";
  import Glyph from "./Glyph.view.svelte";
  import HeroMotion from "./HeroMotion.view.svelte";
  import RibbonMotion from "./RibbonMotion.view.svelte";
  import StepIcon from "./StepIcon.view.svelte";
  import TerminalMotion from "./TerminalMotion.view.svelte";
  import type { TrialInsert } from "./office-host.svelte.js";

  const site = "https://munui.xiyo.dev";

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
  const platforms = [
    {
      id: "windows",
      label: "Windows",
      steps: [
        { icon: "terminal", label: "PowerShell 열기", path: ["시작", "PowerShell"] },
        { icon: "content_copy", label: "명령어 복사", press: "copy" },
        { icon: "content_paste", label: "붙여 넣기", keys: ["Ctrl", "V"] },
        { icon: "keyboard_return", label: "실행", keys: ["Enter"] },
        { icon: "restart_alt", label: "PowerPoint 다시 열기", hint: "완전히 끄고" },
      ],
      install: `irm ${site}/install.ps1 | iex`,
      remove: `irm ${site}/uninstall.ps1 | iex`,
    },
    {
      id: "mac",
      label: "Mac",
      steps: [
        { icon: "terminal", label: "터미널 열기", hint: "PowerPoint를 한 번 연 뒤" },
        { icon: "content_copy", label: "명령어 복사", press: "copy" },
        { icon: "content_paste", label: "붙여 넣기", keys: ["⌘", "V"] },
        { icon: "keyboard_return", label: "실행", keys: ["return"], hint: "접근을 물으면 허용" },
        { icon: "restart_alt", label: "PowerPoint 다시 열기", hint: "완전히 끄고" },
      ],
      install: `curl -fsSL ${site}/install.sh | sh`,
      remove: `curl -fsSL ${site}/install.sh | sh -s -- remove`,
    },
  ] as const;
  type Platform = (typeof platforms)[number]["id"];

  const features = [
    {
      title: "검색",
      body: "아이콘·로고·이모지·국기 29개 세트 5만 7천여 개를 한글이나 영어로 찾습니다. 전체 세트에서 한꺼번에 찾아 세트끼리 견줍니다.",
    },
    {
      title: "굵기·색·배경",
      body: "세트를 디자인(선·면·두 톤·컬러·로고)으로 골라 굵기와 색을 정하고 사각형이나 원 배경을 깝니다.",
    },
    {
      title: "넣기와 복사",
      body: "두 번 누르거나 넣기 단추로 지금 모양 그대로 슬라이드에 넣습니다. SVG라 크게 늘려도 선명하고, 복사해 다른 곳에 붙일 수도 있습니다.",
    },
    {
      title: "기록",
      body: "넣거나 복사한 아이콘을 이 기기에 남겨 두고, 그때의 세트와 모양으로 다시 고릅니다.",
    },
  ];

  const faq = [
    {
      q: "인터넷이 필요한가요?",
      a: "네. 작업창과 아이콘 그림을 열 때 받아 옵니다. 이미 넣은 아이콘은 파일 안에 저장되어 인터넷 없이도 보입니다.",
    },
    {
      q: "어떻게 지우나요?",
      a: "설치하기의 지우기 명령을 실행하고 PowerPoint를 다시 엽니다.",
    },
    {
      q: "어떤 PowerPoint에서 되나요?",
      a: "SVG 넣기를 지원하는 최신 Microsoft 365 PowerPoint입니다. Windows에서 확인했고, Mac과 웹은 시험하는 중입니다.",
    },
    {
      q: "전에 설치했는데 열리지 않습니다.",
      a: "설치 방식이 바뀌었습니다. 설치 한 줄을 다시 실행하고 PowerPoint를 다시 여세요. Windows는 그다음 홈 > 추가 기능 > 더 많은 추가 기능 > 공유 폴더에서 무늬를 한 번 추가합니다.",
    },
  ];

  let platform = $state<Platform>("windows");
  const current = $derived(platforms.find((item) => item.id === platform)!);

  /*
   * PowerPoint에서 쓰는 단계. Windows는 설치가 등록한 공유 폴더에서 처음 한 번 추가해야 삽입 탭의 단추가 PowerPoint를 다시
   * 켜도 남는다. Mac은 추가 기능 목록에서 고른다.
   */
  const usage = $derived<readonly Step[]>([
    {
      icon: "extension",
      label: "처음 한 번",
      path:
        platform === "windows"
          ? ["홈", "추가 기능", "더 많은 추가 기능", "공유 폴더", "무늬", "추가"]
          : ["홈", "추가 기능", "무늬"],
    },
    { icon: "add_box", label: "그다음부터", path: ["삽입", "무늬", "아이콘"] },
    { icon: "search", label: "찾기", hint: "한글·영어로" },
    { icon: "ads_click", label: "두 번 눌러 넣기", hint: "SVG로 들어갑니다" },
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
   * 설치하기 그림의 박자. 4초마다 한 단계씩 넘기고, 단계 칸과 그림이 같은 단계를 보인다.
   * 움직임 줄이기 설정이면 넘기지 않고 다 된 장면(실행, 넣기)에 멈춘다. 5초 넘게 움직이니 멈추기 단추를 둔다(WCAG 2.2.2).
   */
  let tick = $state(0);
  let paused = $state(false);
  let still = $state(false);
  $effect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    still = media.matches;
    const update = () => (still = media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  });
  $effect(() => {
    if (paused || still) return;
    const id = setInterval(() => tick++, 4000);
    return () => clearInterval(id);
  });
  const installPhase = $derived(still ? 3 : tick % 5);

  /*
   * 체험하기: 끼운 작업창(/pane?try)이 넣기를 하면 그 SVG를 메시지로 보내고, 체험 슬라이드에 얹는다.
   * 같은 출처의 메시지만 받는다. SVG는 img의 data URL로 그려 스크립트가 돌지 않는다. 열두 개까지만 둔다.
   */
  /** scale: 아이콘 한 칸에 견준 그림 크기. 배경이 있으면 둘레만큼 커서 아이콘은 늘 같은 크기로 보인다. */
  type Placed = { id: number; src: string; scale: number };
  let placed = $state<Placed[]>([]);
  let placedId = 0;
  $effect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== location.origin) return;
      const data = event.data as Partial<TrialInsert> | null;
      if (data?.type !== "munui:insert" || typeof data.svg !== "string") return;
      const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.svg)}`;
      placed = [...placed, { id: placedId++, src, scale: svgSize(data.svg) / insertSize }].slice(
        -12,
      );
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });
  const usePhase = $derived(still ? 3 : tick % 4);

  function onTabKey(event: KeyboardEvent): void {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = platforms.findIndex((item) => item.id === platform);
    const next = platforms[(index + step + platforms.length) % platforms.length];
    platform = next.id;
    document.getElementById(`tab-${next.id}`)?.focus();
  }

  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

{#snippet chips(items: readonly string[], kind: "key" | "path")}
  <span class={["flex flex-wrap items-center gap-1 text-xs font-semibold"]}>
    {#each items as item, index (item)}
      {#if kind === "path" && index > 0}<span aria-hidden="true" class={["text-surface-700-300"]}
          >›</span
        >{/if}
      {#if kind === "key"}
        <kbd
          class={[
            "inline-flex h-6 min-w-6 items-center justify-center border border-b-2 border-surface-950-50 px-1.5 font-[inherit]",
          ]}>{item}</kbd
        >
      {:else}
        <span class={["inline-flex h-6 items-center bg-surface-200-800 px-1.5"]}>{item}</span>
      {/if}
    {/each}
  </span>
{/snippet}

{#snippet steps(list: readonly Step[], label: string, active: number)}
  <ol
    aria-label={label}
    class={[
      "grid grid-cols-1 gap-px border border-surface-200-800 bg-surface-200-800",
      list.length === 5 ? "md:grid-cols-5" : "md:grid-cols-4",
    ]}
  >
    {#each list as step, index (step.label)}
      <li
        aria-current={index === active ? "step" : undefined}
        class={[
          "flex items-center gap-4 p-4 transition-colors md:flex-col md:items-start md:p-5",
          index === active
            ? "bg-surface-100-900 shadow-[inset_0_3px_0_0_currentColor]"
            : "bg-surface-50-950",
        ]}
      >
        <span aria-hidden="true" class={["w-5 text-sm text-surface-700-300 tabular-nums md:w-auto"]}
          >0{index + 1}</span
        >
        <StepIcon name={step.icon} />
        <span class={["flex flex-col gap-2"]}>
          <span class={["font-semibold"]}>{step.label}</span>
          {#if step.keys}{@render chips(step.keys, "key")}{/if}
          {#if step.path}{@render chips(step.path, "path")}{/if}
          {#if step.hint}<span class={["text-sm text-surface-700-300"]}>{step.hint}</span>{/if}
          {#if step.press === "copy"}
            <button
              type="button"
              aria-label="명령어 복사하기"
              title="눌러서 복사"
              class={["flex w-fit cursor-copy flex-col items-start gap-1", focusRing]}
              onclick={() => copy(current.install)}
            >
              {@render copyFace("small", copied === current.install)}
              <span class={["text-xs text-surface-700-300"]}>클릭하세요!</span>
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
    {done ? "복사함" : "복사"}
  </span>
{/snippet}

{#snippet command(text: string, label: string)}
  <button
    type="button"
    aria-label={`${label} 복사`}
    title="눌러서 복사"
    class={[
      "group flex w-full cursor-copy items-stretch border border-surface-950-50 bg-surface-950-50 text-left text-surface-50-950",
      focusRing,
    ]}
    onclick={() => copy(text)}
  >
    <code
      class={[
        "min-w-0 flex-1 bg-transparent px-4 py-3 text-sm break-all whitespace-pre-wrap text-surface-50-950",
      ]}>{text}</code
    >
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
      <span class={["shrink-0 font-semibold"]}>복사했습니다</span>
      <code class={["min-w-0 truncate bg-transparent text-sm text-surface-950"]}>{copied}</code>
    </div>
  {/if}
</div>

<div class={["min-h-dvh bg-surface-50-950 text-surface-950-50"]}>
  <div class={["mx-auto max-w-6xl border-x border-surface-200-800"]}>
    <header class={["flex h-14 items-stretch border-b border-surface-950-50"]}>
      <a href={resolve("/")} class={["flex items-center gap-2 px-4 font-semibold", focusRing]}>
        <img src="/icons/icon.svg" alt="" width="24" height="24" class={["size-6"]} />
        무늬
      </a>
      <nav aria-label="쪽 안" class={["ml-auto flex items-stretch text-sm"]}>
        <a
          href="#features"
          class={[
            "hidden items-center border-l border-surface-200-800 px-4 hover:bg-surface-100-900 sm:flex",
            focusRing,
          ]}>하는 일</a
        >
        <a
          href="#try"
          class={[
            "flex items-center border-l border-surface-200-800 px-4 hover:bg-surface-100-900",
            focusRing,
          ]}>체험하기</a
        >
        <a
          href="#install"
          class={[
            "flex items-center border-l border-surface-200-800 px-4 hover:bg-surface-100-900",
            focusRing,
          ]}>설치하기</a
        >
        <a
          href="#faq"
          class={[
            "flex items-center border-l border-surface-200-800 px-4 hover:bg-surface-100-900",
            focusRing,
          ]}>묻는 것</a
        >
      </nav>
    </header>

    <main>
      <section
        aria-labelledby="intro"
        class={["grid border-b border-surface-950-50 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"]}
      >
        <div class={["flex flex-col justify-center gap-10 p-6 md:p-10"]}>
          <div class={["flex flex-col gap-4"]}>
            <h1 id="intro" class={["text-5xl font-bold tracking-tight md:text-7xl"]}>무늬</h1>
            <p class={["max-w-md text-xl"]}>
              PowerPoint에서 아이콘을 찾아 바로 슬라이드에 넣습니다.
            </p>
            <p class={["text-surface-700-300"]}>무료이고 계정이 필요 없습니다.</p>
          </div>
          <div class={["flex flex-wrap items-stretch"]}>
            <a
              href="#install"
              class={[
                "flex h-12 items-center border border-surface-950-50 bg-surface-950-50 px-6 font-semibold text-surface-50-950",
                focusRing,
              ]}>설치하기</a
            >
            <a
              href="#try"
              class={[
                "flex h-12 items-center border border-l-0 border-surface-950-50 px-6 hover:bg-surface-100-900",
                focusRing,
              ]}>체험하기</a
            >
          </div>
        </div>
        <div
          class={[
            "flex flex-col justify-center border-t border-surface-950-50 p-6 md:p-10 lg:border-t-0 lg:border-l",
          ]}
        >
          <HeroMotion />
        </div>
      </section>

      <section
        id="features"
        aria-labelledby="features-title"
        class={["border-b border-surface-950-50"]}
      >
        <h2
          id="features-title"
          class={["border-b border-surface-200-800 px-6 py-3 text-sm font-semibold md:px-10"]}
        >
          하는 일
        </h2>
        <ol class={["grid gap-px bg-surface-200-800 sm:grid-cols-2 lg:grid-cols-4"]}>
          {#each features as feature, index (feature.title)}
            <li class={["flex flex-col gap-3 bg-surface-50-950 p-6"]}>
              <span aria-hidden="true" class={["text-sm text-surface-700-300 tabular-nums"]}
                >0{index + 1}</span
              >
              <h3 class={["text-lg font-semibold"]}>{feature.title}</h3>
              <p class={["text-surface-700-300"]}>{feature.body}</p>
            </li>
          {/each}
        </ol>
      </section>

      <section id="try" aria-labelledby="try-title" class={["border-b border-surface-950-50"]}>
        <h2
          id="try-title"
          class={["border-b border-surface-200-800 px-6 py-3 text-sm font-semibold md:px-10"]}
        >
          체험하기
        </h2>
        <div class={["grid grid-cols-[minmax(0,1fr)_auto] gap-px bg-surface-200-800"]}>
          <div class={["flex flex-col justify-center gap-4 bg-surface-100-900 p-3 md:p-10"]}>
            <div
              class={[
                "relative aspect-video w-full overflow-hidden border border-surface-300-700 bg-surface-50-950",
              ]}
            >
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
              {:else}
                <div
                  class={[
                    "absolute inset-0 flex flex-col items-center justify-center gap-3 text-surface-700-300",
                  ]}
                >
                  <StepIcon name="ads_click" />
                  <p class={["hidden px-4 text-center text-sm md:block"]}>
                    작업창에서 아이콘을 두 번 누르면 여기에 들어갑니다
                  </p>
                </div>
              {/each}
            </div>
            <div
              class={[
                "flex flex-wrap items-center justify-between gap-4 text-sm text-surface-700-300",
              ]}
            >
              <p class={["hidden md:block"]}>PowerPoint 없이 브라우저에서 그대로 써 봅니다.</p>
              <button
                type="button"
                disabled={placed.length === 0}
                class={[
                  "h-9 shrink-0 border border-surface-950-50 px-4 font-semibold text-surface-950-50 hover:bg-surface-200-800 disabled:opacity-40",
                  focusRing,
                ]}
                onclick={() => (placed = [])}>비우기</button
              >
            </div>
          </div>
          <div class={["flex justify-center bg-surface-50-950 p-3 md:p-10"]}>
            <iframe
              src="/pane?try"
              title="무늬 작업창 체험"
              loading="lazy"
              allow="clipboard-write"
              class={["h-[640px] w-[clamp(220px,40vw,360px)] border border-surface-950-50"]}
            ></iframe>
          </div>
        </div>
      </section>

      <section
        id="install"
        aria-labelledby="install-title"
        class={["border-b border-surface-950-50"]}
      >
        <div class={["flex items-stretch border-b border-surface-200-800"]}>
          <h2 id="install-title" class={["flex-1 px-6 py-3 text-sm font-semibold md:px-10"]}>
            설치하기
          </h2>
          {#if !still}
            <button
              type="button"
              class={[
                "border-l border-surface-200-800 px-4 text-sm hover:bg-surface-100-900",
                focusRing,
              ]}
              aria-label={`설치 그림 ${paused ? "다시 보기" : "멈추기"}`}
              onclick={() => (paused = !paused)}>{paused ? "다시 보기" : "멈추기"}</button
            >
          {/if}
        </div>
        <div class={["flex flex-col gap-4 p-6 md:p-10"]}>
          <div role="tablist" aria-label="운영체제" class={["flex border border-surface-950-50"]}>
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
            class={["flex flex-col gap-6"]}
          >
            {@render steps(current.steps, `${current.label}에 설치하는 단계`, installPhase)}
            {@render command(current.install, `${current.label} 설치 명령`)}
            <TerminalMotion platform={current.id} command={current.install} phase={installPhase} />
            <h3 class={["pt-4 font-semibold"]}>PowerPoint에서</h3>
            {@render steps(usage, "PowerPoint에서 쓰는 단계", usePhase)}
            <RibbonMotion phase={usePhase} platform={current.id} />
            <h3 class={["pt-4 font-semibold"]}>지우기</h3>
            {@render command(current.remove, `${current.label} 지우기 명령`)}
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-title">
        <h2
          id="faq-title"
          class={["border-b border-surface-200-800 px-6 py-3 text-sm font-semibold md:px-10"]}
        >
          자주 묻는 것
        </h2>
        <div class={["flex flex-col"]}>
          {#each faq as item (item.q)}
            <details name="faq" class={["group border-b border-surface-200-800"]}>
              <summary
                class={[
                  "flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 font-semibold hover:bg-surface-100-900 md:px-10 [&::-webkit-details-marker]:hidden",
                  focusRing,
                ]}
              >
                {item.q}
                <span aria-hidden="true" class={["text-xl leading-none group-open:rotate-45"]}
                  >+</span
                >
              </summary>
              <p class={["px-6 pb-5 text-surface-700-300 md:px-10"]}>{item.a}</p>
            </details>
          {/each}
        </div>
      </section>
    </main>

    <footer class={["grid border-t border-surface-950-50 text-sm sm:grid-cols-4"]}>
      <a
        href={resolve("/suggestions")}
        class={["flex h-12 items-center px-6 hover:bg-surface-100-900", focusRing]}>건의하기</a
      >
      <a
        href={resolve("/support")}
        class={[
          "flex h-12 items-center border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
          focusRing,
        ]}>지원</a
      >
      <a
        href={resolve("/privacy")}
        class={[
          "flex h-12 items-center border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
          focusRing,
        ]}>개인정보처리방침</a
      >
      <a
        href={resolve("/license")}
        class={[
          "flex h-12 items-center border-t border-surface-200-800 px-6 hover:bg-surface-100-900 sm:border-t-0 sm:border-l",
          focusRing,
        ]}>라이선스</a
      >
    </footer>
  </div>
</div>
