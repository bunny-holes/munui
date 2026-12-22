<!--
  @component 설치하기의 PowerPoint에서 쓰는 법 그림. PowerPoint 창을 먹톤으로 줄여 네 단계를 차례로 보인다.
  phase 0: 홈 › 추가 기능 › 무늬(처음 한 번), 1: 삽입 › 무늬 › 아이콘, 2: 작업창에서 찾기, 3: 두 번 눌러 슬라이드에 넣기.
  Windows는 처음 한 번을 공유 폴더에서 추가한다. 그림은 줄여서 같은 목록으로 보이고 자막만 그 길을 적는다.
  단계는 소개 페이지가 정해 넘긴다. 장식이라 화면 낭독기에는 숨긴다. 좌표는 viewBox(480×220) 단위다.
-->
<script lang="ts">
  import { locale, t } from "#lib/shared/i18n/index.js";
  import { stepPaths } from "./StepIcon.view.svelte";

  type Props = {
    /** 0~3. 지금 보이는 단계. */
    phase: number;
    /** 처음 한 번의 자막을 이 운영체제의 길로 적는다. */
    platform?: "windows" | "mac";
  };

  let { phase, platform = "mac" }: Props = $props();

  /** 글자 폭(글자 크기 10)의 어림: 한글·한자·가나는 10, 나머지는 6. 탭 밑줄과 다른 언어의 탭 자리에 쓴다. */
  const textWidth = (text: string) =>
    [...text].reduce((sum, char) => sum + (/[\u1100-\uffdc]/.test(char) ? 10 : 6), 0);
  /** 탭. 한국어는 그려 둔 자리 그대로, 다른 언어는 글자 폭에 맞춰 차례로 놓는다. */
  const tabs = $derived.by(() => {
    const labels = [t("ribbon.file"), t("ribbon.home"), t("ribbon.insert"), t("ribbon.design")];
    if (locale.language === "ko")
      return labels.map((label, at) => ({ label, x: [16, 52, 80, 116][at] }));
    let x = 16;
    return labels.map((label) => {
      const tab = { label, x };
      x += textWidth(label) + 16;
      return tab;
    });
  });
  /*
   * 한 단계 안의 시각(초). 커서가 걸음(walk, 3.8초)의 22%·52%·85%에 누른다(tapA·tapB·tapC).
   * 화면의 바뀜은 모두 누른 뒤에 일어난다: 누르기 전에는 앞 모습, 누른 뒤에는 새 모습.
   */
  const tapA = 0.84;
  const tapB = 1.98;
  const tapC = 3.23;
  /** 넣기 단계의 두 번 누름. */
  const dbl = [0.95, 1.18];

  type Show = "on" | "off" | { in: number } | { out: number };
  /** 보임 상태를 class와 style로. in은 그 시각에 나타나고, out은 그 시각까지 보이다 사라진다. */
  const show = (state: Show) =>
    state === "on"
      ? { class: "" }
      : state === "off"
        ? { class: "off" }
        : "in" in state
          ? { class: "in", style: `--at: ${state.in}s` }
          : { class: "out", style: `--at: ${state.out}s` };

  /** 홈 리본: 처음 단계에 홈 탭을 누르면 나타나고, 다음 단계에 삽입 탭을 누르면 사라진다. */
  const home = $derived(show(phase === 0 ? { in: tapA } : phase === 1 ? { out: tapA } : "off"));
  const insert = $derived(show(phase === 1 ? { in: tapA } : phase === 0 ? { out: tapA } : "on"));
  /** 추가 기능 목록: 추가 기능을 누르면 열리고, 무늬를 누르면 닫힌다. */
  const drop = $derived(phase === 0 ? show({ in: tapB }) : show("off"));
  const dropClose = $derived(phase === 0 ? show({ out: tapC + 0.15 }) : show("off"));
  /** 무늬 줄에 커서가 닿으면 밝힌다. */
  const dropHover = $derived(phase === 0 ? show({ in: tapC - 0.45 }) : show("off"));
  /** 아이콘 단추가 눌린 모습. */
  const pressed = $derived(phase === 1 ? show({ in: tapB }) : show("off"));
  /** 작업창: 아이콘을 누르면 열리고 그 뒤 단계 내내 열려 있다. */
  const pane = $derived(show(phase === 1 ? { in: tapB + 0.3 } : phase >= 2 ? "on" : "off"));
  /** 검색: 칸을 누르면 커서(|)가 서고, 한 글자씩 친다. 다 치면 결과가 별 모양으로 바뀐다. */
  const query = "star";
  const typeAt = (index: number) => 1.05 + index * 0.32;
  const typedAll = typeAt(query.length - 1) + 0.35;
  const placeholder = $derived(show(phase === 1 ? "on" : phase === 2 ? { out: typeAt(0) } : "off"));
  const letter = (index: number) =>
    show(phase === 2 ? { in: typeAt(index) } : phase === 3 ? "on" : "off");
  /** 커서(|)가 칸마다 서 있는 동안: 검색 칸을 누른 뒤부터 글자를 칠 때마다 한 칸씩 옮긴다. */
  const caretWindows = [tapA, ...query.split("").map((_, index) => typeAt(index))].map(
    (from, index, list): [number, number] => [from, list[index + 1] ?? 99],
  );
  const before = $derived(show(phase === 1 ? "on" : phase === 2 ? { out: typedAll } : "off"));
  const results = $derived(show(phase === 2 ? { in: typedAll } : phase === 3 ? "on" : "off"));
  /** 고른 칸: 별 칸을 누르면 칠해지고, 넣기 단계 내내 그대로다. */
  const pick = $derived(show(phase === 2 ? { in: tapC } : phase === 3 ? "on" : "off"));
  /** 슬라이드의 별: 두 번 누른 뒤에 들어간다. */
  const placed = $derived(show(phase === 3 ? { in: dbl[1] + 0.25 } : "off"));

  /** 무엇을 왜 누르는지 슬라이드 위에 한 줄로 적는다. [나타나는 시각, 글]. */
  const captions = $derived<[number, string][][]>([
    platform === "windows"
      ? [
          [0, t("caption.home")],
          [tapA + 0.1, t("caption.moreAddIns")],
          [tapB + 0.1, t("caption.sharedFolder")],
          [tapC + 0.15, t("caption.added")],
        ]
      : [
          [0, t("caption.home")],
          [tapA + 0.1, t("caption.openAddIns")],
          [tapB + 0.1, t("caption.pick")],
          [tapC + 0.15, t("caption.on")],
        ],
    [
      [0, t("caption.insert")],
      [tapA + 0.1, t("caption.icons")],
      [tapB + 0.3, t("caption.opened")],
    ],
    [
      [0, t("caption.searchBox")],
      [tapA + 0.1, t("caption.type")],
      [typedAll, t("caption.choose")],
    ],
    [
      [0, t("caption.double")],
      [dbl[1] + 0.25, t("caption.inserted")],
    ],
  ]);
  const caption = $derived(captions[phase] ?? captions[0]);

  /** 작업창 격자 네 칸 두 줄. 실제 작업창처럼 머리줄(검색·기록·도움말)과 세트 줄 아래 격자, 그 아래 미리보기와 넣기·복사 줄이다. 둘째 칸(별)을 넣는다. */
  const cell = 34.5;
  const gridX = 336;
  const gridY = 119;
  const cells = Array.from({ length: 8 }, (_, index) => ({
    x: gridX + (index % 4) * cell,
    y: gridY + Math.floor(index / 4) * cell,
    cx: gridX + (index % 4) * cell + cell / 2,
    cy: gridY + Math.floor(index / 4) * cell + cell / 2,
  }));
  const picked = cells[1];
  const star = (cx: number, cy: number, r: number) =>
    Array.from({ length: 10 }, (_, index) => {
      const angle = (Math.PI / 5) * index - Math.PI / 2;
      const radius = index % 2 === 0 ? r : r * 0.45;
      return `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
    }).join(" ");

  /** 누르는 자리(커서 끝이 닿는 곳). */
  const spot = {
    homeTab: { x: 57, y: 16 },
    addIns: { x: 392, y: 43 },
    munui: { x: 392, y: 115 },
    insertTab: { x: 89, y: 16 },
    iconButton: { x: 392, y: 43 },
    search: { x: 392, y: 94 },
    star: { x: picked.cx, y: picked.cy },
  };
  /**
   * 단계마다 커서가 지나는 네 자리. 앞 단계가 끝난 자리에서 시작해 누를 곳을 차례로 누른다.
   * 0: 홈 탭 → 추가 기능 → 무늬, 1: 삽입 탭 → 아이콘, 2: 검색 칸 → 별 칸, 3: 별 칸을 두 번 누른다.
   */
  const paths = [
    [spot.star, spot.homeTab, spot.addIns, spot.munui],
    [spot.munui, spot.insertTab, spot.iconButton, spot.iconButton],
    [spot.iconButton, spot.search, spot.search, spot.star],
    [spot.star, spot.star, spot.star, spot.star],
  ];
  const path = $derived(paths[phase] ?? paths[0]);
  /**
   * 단계마다 누르는 자리. a·b·c는 첫째·둘째·셋째 자리에 닿은 뒤의 누름이고, dd는 셋째 자리를 두 번 누른다.
   * 0: 홈 탭, 추가 기능, 무늬 / 1: 삽입 탭, 아이콘 / 2: 검색 칸, 별 칸 / 3: 별 칸 두 번.
   */
  const taps = ["abc", "ab", "ac", "dd"];
  const pointerStyle = $derived(
    path.map((point, index) => `--x${index}: ${point.x}px; --y${index}: ${point.y}px;`).join(" "),
  );
</script>

<div class={["border border-surface-200-800 bg-surface-100-900 p-1 md:p-6"]}>
  <!-- 단계가 바뀌면 통째로 다시 그려 모든 움직임이 그 단계의 0초부터 돈다. -->
  {#key phase}
    <svg
      viewBox="0 0 480 220"
      aria-hidden="true"
      class={["mx-auto block w-full max-w-2xl fill-none stroke-surface-950-50 text-[10px]"]}
      data-phase={phase}
    >
      <rect x="0.5" y="0.5" width="479" height="219" class={["fill-surface-50-950 stroke-none"]} />

      <!-- 탭: 평소 글 위에, 누른 탭만 굵은 글과 밑줄을 겹친다. -->
      {#each tabs as tab (tab.label)}
        <text x={tab.x} y="18" class={["fill-surface-700-300 stroke-none"]}>{tab.label}</text>
      {/each}
      {#each [{ tab: tabs[1], state: home }, { tab: tabs[2], state: insert }] as active (active.tab.label)}
        <g class={active.state.class} style={active.state.style}>
          <rect
            x={active.tab.x - 2}
            y="6"
            width={textWidth(active.tab.label) + 4}
            height="16"
            class={["fill-surface-50-950 stroke-none"]}
          />
          <text x={active.tab.x} y="18" class={["fill-surface-950-50 stroke-none font-semibold"]}>
            {active.tab.label}
          </text>
          <rect
            x={active.tab.x}
            y="23"
            width={textWidth(active.tab.label)}
            height="2"
            class={["fill-surface-950-50 stroke-none"]}
          />
        </g>
      {/each}
      <path d="M0 26.5h480M0 78.5h480" class={["stroke-surface-300-700"]} />

      <!-- 리본: 홈 -->
      <g class={home.class} style={home.style}>
        <rect x="1" y="27" width="478" height="51" class={["fill-surface-50-950 stroke-none"]} />
        <g class={["stroke-surface-300-700"]}>
          <rect x="16.5" y="36.5" width="28" height="30" />
          <rect x="54.5" y="36.5" width="60" height="12" />
          <rect x="54.5" y="54.5" width="60" height="12" />
          <rect x="124.5" y="36.5" width="80" height="12" />
          <rect x="124.5" y="54.5" width="80" height="12" />
        </g>
        <rect x="366" y="32" width="52" height="42" class={["fill-surface-950-50 stroke-none"]} />
        <svg x="382" y="35" width="20" height="20" viewBox="0 -960 960 960">
          <path d={stepPaths.extension} class={["fill-surface-50-950 stroke-none"]} />
        </svg>
        <text x="392" y="68" text-anchor="middle" class={["fill-surface-50-950 stroke-none"]}>
          {t("ribbon.addIns")}
        </text>
      </g>

      <!-- 리본: 삽입. 아이콘 단추는 평소 흰 바탕에 먹 글자, 누르면 먹 바탕에 흰 글자. -->
      <g class={insert.class} style={insert.style}>
        <rect x="1" y="27" width="478" height="51" class={["fill-surface-50-950 stroke-none"]} />
        <g class={["stroke-surface-300-700"]}>
          <rect x="16.5" y="36.5" width="28" height="30" />
          <rect x="54.5" y="36.5" width="28" height="30" />
          <rect x="92.5" y="36.5" width="28" height="30" />
          <rect x="130.5" y="36.5" width="28" height="30" />
          <path d="M352.5 34v40" />
        </g>
        <rect x="366.5" y="32.5" width="51" height="41" class={["stroke-surface-300-700"]} />
        <image href="/icons/icon.svg" x="382" y="36" width="20" height="20" />
        <text x="392" y="68" text-anchor="middle" class={["fill-surface-950-50 stroke-none"]}>
          {t("ribbon.icons")}
        </text>
        <g class={pressed.class} style={pressed.style}>
          <rect x="366" y="32" width="52" height="42" class={["fill-surface-950-50 stroke-none"]} />
          <image href="/icons/icon.svg" x="382" y="36" width="20" height="20" />
          <text x="392" y="68" text-anchor="middle" class={["fill-surface-50-950 stroke-none"]}>
            {t("ribbon.icons")}
          </text>
        </g>
      </g>

      <!-- 슬라이드 편집 영역: 창 바깥 배경과 다른 면으로 칠해 창이 끝까지 보이게 한다. -->
      <rect x="1" y="79" width="478" height="140" class={["fill-surface-200-800 stroke-none"]} />
      <rect
        x="45.5"
        y="98.5"
        width="240"
        height="104"
        class={["fill-surface-50-950 stroke-surface-300-700"]}
      />
      <g class={placed.class} style={placed.style}>
        <polygon points={star(165, 150, 26)} class={["fill-surface-950-50 stroke-none"]} />
      </g>

      <!-- 지금 하는 일: 슬라이드 위 한 줄 -->
      {#each caption as [at, text], index (index)}
        {const next = $derived(caption[index + 1]?.[0])}
        <text
          x="46"
          y="93"
          class={[
            "caption fill-surface-950-50 stroke-none font-semibold",
            next !== undefined && "mid",
          ]}
          style={`--at: ${at}s; --until: ${next ?? 99}s`}
        >
          {text}
        </text>
      {/each}

      <!-- 작업창: 검색, 격자, 미리보기와 넣기 -->
      <g class={pane.class} style={pane.style}>
        <rect x="330.5" y="79.5" width="149" height="140" class={["fill-surface-50-950"]} />
        <rect x="336.5" y="85.5" width="100" height="18" />
        <!-- 검색칸 옆 기록·도움말, 그 아래 세트 고르기와 칸 수(4칸) -->
        <rect x="438.5" y="85.5" width="17" height="18" class={["stroke-surface-300-700"]} />
        <circle cx="447" cy="94.5" r="4.5" />
        <path d="M447 92v2.5l1.8 1.2" />
        <rect x="456.5" y="85.5" width="17" height="18" class={["stroke-surface-300-700"]} />
        <circle cx="465" cy="94.5" r="4.5" />
        <path d="M463.7 93.3a1.4 1.4 0 1 1 1.9 1.3c-.4.2-.6.5-.6.9" />
        <rect x="336.5" y="106.5" width="95" height="10" class={["stroke-surface-300-700"]} />
        <rect x="340" y="109" width="5" height="5" class={["fill-surface-950-50 stroke-none"]} />
        <rect x="349" y="110" width="28" height="3" class={["fill-surface-950-50 stroke-none"]} />
        <rect x="433.5" y="106.5" width="12" height="10" class={["stroke-surface-300-700"]} />
        <rect x="447.5" y="106.5" width="12" height="10" class={["stroke-surface-300-700"]} />
        <rect x="461.5" y="106.5" width="12" height="10" class={["fill-surface-950-50"]} />
        <svg x="340" y="88" width="12" height="12" viewBox="0 -960 960 960">
          <path d={stepPaths.search} class={["fill-surface-950-50 stroke-none"]} />
        </svg>
        <g class={placeholder.class} style={placeholder.style}>
          <text x="356" y="98" class={["fill-surface-700-300 stroke-none"]}>
            {t("ribbon.search")}
          </text>
        </g>
        {#each query as char, index (index)}
          {const state = $derived(letter(index))}
          <text
            x={356 + index * 6.2}
            y="98"
            class={["fill-surface-950-50 stroke-none font-mono", state.class]}
            style={state.style}
          >
            {char}
          </text>
        {/each}
        <!-- 글자 뒤 커서(|): 친 글자 수만큼 오른쪽에 선다. 칸 별로 그 동안만 보인다. -->
        {#if phase === 2}
          {#each caretWindows as [from, until], index (index)}
            <rect
              x={356 + index * 6.2}
              y="89"
              width="1"
              height="11"
              class={["window fill-surface-950-50 stroke-none", until < 99 && "mid"]}
              style={`--at: ${from}s; --until: ${until}s`}
            />
          {/each}
        {/if}

        {#each cells as item, index (index)}
          <rect
            x={item.x + 0.5}
            y={item.y + 0.5}
            width={cell}
            height={cell}
            class={["fill-surface-50-950 stroke-surface-300-700"]}
          />
        {/each}
        <!-- 치기 전: 여러 모양 -->
        <g class={["stroke-surface-950-50", before.class]} style={before.style}>
          <circle cx={cells[0].cx} cy={cells[0].cy} r="7.5" />
          <path
            d={`M${cells[1].cx - 8} ${cells[1].cy + 2}l8-8 8 8M${cells[1].cx - 5} ${cells[1].cy}v7h10v-7`}
          />
          <rect x={cells[2].cx - 7} y={cells[2].cy - 7} width="14" height="14" />
          <path d={`M${cells[3].cx} ${cells[3].cy - 7}l8 14h-16z`} />
          <path d={`M${cells[4].cx} ${cells[4].cy - 8}v16M${cells[4].cx - 8} ${cells[4].cy}h16`} />
          <path d={`M${cells[5].cx} ${cells[5].cy - 8}l8 8-8 8-8-8z`} />
          <circle cx={cells[6].cx} cy={cells[6].cy} r="7.5" />
          <circle cx={cells[6].cx} cy={cells[6].cy} r="2" class={["fill-surface-950-50"]} />
          <path
            d={`M${cells[7].cx - 8} ${cells[7].cy - 5}h16M${cells[7].cx - 8} ${cells[7].cy}h16M${cells[7].cx - 8} ${cells[7].cy + 5}h16`}
          />
        </g>
        <!-- 다 친 뒤: 별 모양들 -->
        <g class={results.class} style={results.style}>
          <polygon points={star(cells[0].cx, cells[0].cy, 9)} class={["stroke-surface-950-50"]} />
          <polygon
            points={star(picked.cx, picked.cy, 9)}
            class={["fill-surface-950-50 stroke-none"]}
          />
          <circle cx={cells[2].cx} cy={cells[2].cy} r="9" class={["stroke-surface-950-50"]} />
          <polygon
            points={star(cells[2].cx, cells[2].cy, 5.5)}
            class={["fill-surface-950-50 stroke-none"]}
          />
          <polygon
            points={star(cells[3].cx - 5, cells[3].cy, 5)}
            class={["fill-surface-950-50 stroke-none"]}
          />
          <polygon
            points={star(cells[3].cx + 5, cells[3].cy, 5)}
            class={["stroke-surface-950-50"]}
          />
          <path
            d={`M${cells[4].cx} ${cells[4].cy - 9}q1.5 7.5 9 9q-7.5 1.5-9 9q-1.5-7.5-9-9q7.5-1.5 9-9z`}
            class={["fill-surface-950-50 stroke-none"]}
          />
        </g>
        <!-- 고른 칸: 먹으로 차고 별이 희어진다 -->
        <g class={pick.class} style={pick.style}>
          <rect
            x={picked.x + 0.5}
            y={picked.y + 0.5}
            width={cell}
            height={cell}
            class={["fill-surface-950-50 stroke-surface-950-50"]}
          />
          <polygon
            points={star(picked.cx, picked.cy, 9)}
            class={["fill-surface-50-950 stroke-none"]}
          />
        </g>

        <!-- 미리보기와 이름, 넣기|복사 -->
        <rect x="336.5" y="191.5" width="24" height="24" />
        <g class={pick.class} style={pick.style}>
          <polygon points={star(348.5, 203.5, 8)} class={["fill-surface-950-50 stroke-none"]} />
          <text x="366" y="207" class={["fill-surface-950-50 stroke-none font-semibold"]}>
            star
          </text>
        </g>
        <rect x="405.5" y="191.5" width="34" height="24" class={["fill-surface-950-50"]} />
        <svg x="415.5" y="196.5" width="14" height="14" viewBox="0 0 20 20">
          <path
            d="M7 5.5H1.5v12h17v-12H13M10 1v11.5M6.5 9l3.5 3.5L13.5 9"
            class={["stroke-surface-50-950"]}
            stroke-width="1.5"
          />
        </svg>
        <rect x="439.5" y="191.5" width="34" height="24" class={["stroke-surface-300-700"]} />
        <rect x="453" y="200.5" width="6" height="7" />
        <path d="M455.5 198.5h5.5v7" />

        <!-- 두 번 누름 -->
        {#if phase === 3}
          <g class={["clicks stroke-surface-50-950"]}>
            <circle cx={picked.cx} cy={picked.cy} r="13" style={`--at: ${dbl[0]}s`} />
            <circle cx={picked.cx} cy={picked.cy} r="13" style={`--at: ${dbl[1]}s`} />
          </g>
        {/if}
      </g>

      <!-- 추가 기능 목록: 리본과 슬라이드 위에 떠서 열린다. -->
      <g class={drop.class} style={drop.style}>
        <g class={dropClose.class} style={dropClose.style}>
          <rect x="330.5" y="76.5" width="130" height="52" class={["fill-surface-50-950"]} />
          <text x="338" y="91" class={["fill-surface-700-300 stroke-none"]}>
            {t("ribbon.myAddIns")}
          </text>
          <rect x="334" y="101" width="123" height="24" class={["stroke-surface-300-700"]} />
          <g class={dropHover.class} style={dropHover.style}>
            <rect
              x="334"
              y="101"
              width="123"
              height="24"
              class={["fill-surface-200-800 stroke-surface-950-50"]}
            />
          </g>
          <image href="/icons/icon.svg" x="340" y="105" width="16" height="16" />
          <text x="362" y="117" class={["fill-surface-950-50 stroke-none font-semibold"]}>
            {t("brand")}
          </text>
        </g>
      </g>

      <!-- 창 테두리: 모든 면 위에 그려 네 변이 끝까지 보인다. -->
      <rect x="0.5" y="0.5" width="479" height="219" />

      <!--
        커서: 끝(0,0)이 누르는 자리에 닿는다. 사람처럼 옮기고, 멈추고, 누르고, 잠깐 있다가 다음 자리로 간다.
        누를 때 커서가 살짝 눌리고 끝에 고리가 퍼진다. 누르는 횟수는 단계마다 다르다(taps).
      -->
      <g class={["pointer", `taps-${taps[phase] ?? "abc"}`]} style={pointerStyle}>
        <circle r="7" class={["tap fill-none stroke-surface-950-50"]} />
        <path d="M0 0v15l4-4 3 7 3-1-3-7h6z" class={["arrow fill-surface-50-950"]} />
      </g>
    </svg>
  {/key}
</div>

<style>
  /* 보임: off는 숨김, in은 --at에 나타남, out은 --at까지 보이다 사라짐. 움직임 줄이기면 끝 모습만 보인다. */
  .off,
  .out {
    opacity: 0;
  }
  .caption.mid,
  .window.mid {
    display: none;
  }
  .pointer {
    translate: var(--x3) var(--y3);
  }
  .arrow,
  .tap {
    transform-box: fill-box;
  }
  .arrow {
    transform-origin: 0 0;
  }
  .tap {
    transform-origin: center;
    opacity: 0;
  }
  .clicks circle {
    transform-box: fill-box;
    transform-origin: center;
    opacity: 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    .pointer {
      animation: walk 3.8s ease-in-out both;
    }
    .taps-abc .arrow {
      animation: press-abc 3.8s both;
    }
    .taps-abc .tap {
      animation: ring-abc 3.8s both;
    }
    .taps-ab .arrow {
      animation: press-ab 3.8s both;
    }
    .taps-ab .tap {
      animation: ring-ab 3.8s both;
    }
    .taps-ac .arrow {
      animation: press-ac 3.8s both;
    }
    .taps-ac .tap {
      animation: ring-ac 3.8s both;
    }
    .taps-dd .arrow {
      animation: press-dd 3.8s both;
    }
    .taps-dd .tap {
      animation: ring-dd 3.8s both;
    }
    .in {
      animation: appear 0.15s var(--at) backwards;
    }
    .out {
      animation: hold 0.01s var(--at) backwards;
    }
    .caption.mid,
    .window.mid {
      display: inline;
      opacity: 0;
      animation:
        appear 0.15s calc(var(--at) + 0.15s) forwards,
        vanish 0.15s var(--until) forwards;
    }
    .caption:not(.mid) {
      animation: appear 0.15s calc(var(--at) + 0.15s) backwards;
    }
    .window:not(.mid) {
      animation: appear 0.15s var(--at) backwards;
    }
    .clicks circle {
      animation: ripple 0.5s ease-out var(--at) backwards;
    }
  }
  /*
   * 걸음(3.8초): 옮기기 18% → 머물기 12% (그 사이 22%에 누름) → 옮기기 18% → 머물기 14% (52%에 누름) → 옮기기 18% →
   * 머물기 20% (85%에 누름). 누름은 tap-* 가 맡는다.
   */
  @keyframes walk {
    0% {
      translate: var(--x0) var(--y0);
    }
    18%,
    30% {
      translate: var(--x1) var(--y1);
    }
    48%,
    62% {
      translate: var(--x2) var(--y2);
    }
    80%,
    100% {
      translate: var(--x3) var(--y3);
    }
  }
  /* 누름: 커서가 살짝 줄었다 돌아오고, 끝의 고리가 퍼지며 사라진다. 이름 끝은 누르는 자리다(taps). */
  @keyframes press-abc {
    0%,
    20%,
    25%,
    50%,
    55%,
    83%,
    88%,
    100% {
      scale: 1;
    }
    22%,
    52%,
    85% {
      scale: 0.82;
    }
  }
  @keyframes ring-abc {
    0% {
      opacity: 0;
      scale: 0.3;
    }
    21.9% {
      opacity: 0;
      scale: 0.3;
    }
    22% {
      opacity: 1;
      scale: 0.3;
    }
    30% {
      opacity: 0;
      scale: 1.6;
    }
    51.9% {
      opacity: 0;
      scale: 0.3;
    }
    52% {
      opacity: 1;
      scale: 0.3;
    }
    60% {
      opacity: 0;
      scale: 1.6;
    }
    84.9% {
      opacity: 0;
      scale: 0.3;
    }
    85% {
      opacity: 1;
      scale: 0.3;
    }
    93% {
      opacity: 0;
      scale: 1.6;
    }
    100% {
      opacity: 0;
      scale: 1.6;
    }
  }
  @keyframes press-ab {
    0%,
    20%,
    25%,
    50%,
    55%,
    100% {
      scale: 1;
    }
    22%,
    52% {
      scale: 0.82;
    }
  }
  @keyframes ring-ab {
    0% {
      opacity: 0;
      scale: 0.3;
    }
    21.9% {
      opacity: 0;
      scale: 0.3;
    }
    22% {
      opacity: 1;
      scale: 0.3;
    }
    30% {
      opacity: 0;
      scale: 1.6;
    }
    51.9% {
      opacity: 0;
      scale: 0.3;
    }
    52% {
      opacity: 1;
      scale: 0.3;
    }
    60% {
      opacity: 0;
      scale: 1.6;
    }
    100% {
      opacity: 0;
      scale: 1.6;
    }
  }
  @keyframes press-ac {
    0%,
    20%,
    25%,
    83%,
    88%,
    100% {
      scale: 1;
    }
    22%,
    85% {
      scale: 0.82;
    }
  }
  @keyframes ring-ac {
    0% {
      opacity: 0;
      scale: 0.3;
    }
    21.9% {
      opacity: 0;
      scale: 0.3;
    }
    22% {
      opacity: 1;
      scale: 0.3;
    }
    30% {
      opacity: 0;
      scale: 1.6;
    }
    84.9% {
      opacity: 0;
      scale: 0.3;
    }
    85% {
      opacity: 1;
      scale: 0.3;
    }
    93% {
      opacity: 0;
      scale: 1.6;
    }
    100% {
      opacity: 0;
      scale: 1.6;
    }
  }
  @keyframes press-dd {
    0%,
    23%,
    28%,
    29%,
    34%,
    100% {
      scale: 1;
    }
    25%,
    31% {
      scale: 0.82;
    }
  }
  @keyframes ring-dd {
    0%,
    24.9% {
      opacity: 0;
      scale: 0.3;
    }
    25% {
      opacity: 1;
      scale: 0.3;
    }
    30.8% {
      opacity: 0;
      scale: 1.6;
    }
    30.9% {
      opacity: 0;
      scale: 0.3;
    }
    31% {
      opacity: 1;
      scale: 0.3;
    }
    39%,
    100% {
      opacity: 0;
      scale: 1.6;
    }
  }
  @keyframes appear {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes ripple {
    from {
      opacity: 1;
      scale: 0.4;
    }
    to {
      opacity: 0;
      scale: 1.4;
    }
  }
  @keyframes vanish {
    to {
      opacity: 0;
    }
  }
  /* out: 지연 동안 처음 모습(보임)으로 있다가 끝나면 숨는다. */
  @keyframes hold {
    from,
    to {
      opacity: 1;
    }
  }
</style>
