<!--
  @component 소개 페이지 첫 화면의 움직이는 그림. PowerPoint 창(리본, 슬라이드, 무늬 작업창)을 먹톤의 선과 면으로 줄여
  아이콘을 고르고, 굵기를 올리고, 두 번 눌러 슬라이드에 넣고, 크게 늘리는 한 바퀴(8초)를 되풀이한다. 그림은 장식이라
  화면 낭독기에는 숨기고 같은 뜻을 아래 설명 문장으로 둔다.

  작업창은 실제 작업창(`IconPicker`, `InsertPanel`)의 배치를 줄여 그린다: 머리줄(검색칸·기록·도움말), 세트 고르기와 칸 수,
  4칸 격자, 넣기 판(미리보기·이름·색, 배경, 스타일·채움, 굵기, 넣기|복사 반반). 작업창 배치가 바뀌면 이 그림도 바꾼다.
  `__snapshots__/HeroMotion.scene.txt`가 마지막 장면의 도형을 적어 두어 바꾼 것이 시험 diff로 드러난다.

  - 움직임 줄이기 설정이면 움직이지 않고 마지막 장면(굵고 크게 늘린 아이콘)을 보인다. 움직임은 그 설정이 없을 때만 붙인다.
  - 5초 넘게 도는 움직임이라 멈추기 단추를 둔다(WCAG 2.2.2).
  - 화면 밖으로 멀리 나가면 content-visibility: auto로 그리기를 건너뛴다.
  - 좌표는 viewBox(480×300) 단위다. 선은 크기와 상관없이 1px로 그린다.
-->
<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";

  const uid = $props.id();

  let paused = $state(false);

  /** Material Symbols Outlined `favorite`(광학 크기 48)의 굵기별 모양. 고른 칸의 아이콘이 이 순서로 굵어진다. */
  const hearts = {
    400: "m480-121-41-37q-105.77-97.12-174.88-167.56Q195-396 154-451.5T96.5-552Q80-597 80-643q0-90.15 60.5-150.58Q201-854 290-854q57 0 105.5 27t84.5 78q42-54 89-79.5T670-854q89 0 149.5 60.42Q880-733.15 880-643q0 46-16.5 91T806-451.5Q765-396 695.88-325.56 626.77-255.12 521-158l-41 37Zm0-79q101.24-93 166.62-159.5Q712-426 750.5-476t54-89.14q15.5-39.13 15.5-77.72 0-66.14-42-108.64T670.22-794q-51.52 0-95.37 31.5T504-674h-49q-26-56-69.85-88-43.85-32-95.37-32Q224-794 182-751.5t-42 108.82q0 38.68 15.5 78.18 15.5 39.5 54 90T314-358q66 66 166 158Zm0-297Z",
    500: "m479.76-112.87-45.06-40.59q-106.49-97.83-175.96-168.75-69.48-70.92-110.72-126.9-41.24-55.98-57.74-101.57-16.5-45.6-16.5-92.34 0-92.8 62.21-155 62.22-62.2 153.77-62.2 56.83 0 105.18 26.29 48.34 26.28 84.82 76.32 42.48-53.04 89.25-77.82 46.77-24.79 100.75-24.79 91.96 0 154.21 62.21 62.25 62.2 62.25 155.01 0 46.71-16.5 92.19t-57.74 101.46q-41.24 55.98-110.8 127.04-69.57 71.07-176.11 168.85l-45.31 40.59Zm-.12-89.76q101.12-93 166.26-159.14 65.14-66.14 103.4-115.78 38.27-49.65 53.53-88.46 15.26-38.81 15.26-76.84 0-65.19-41.49-107.22-41.49-42.02-106.5-42.02-50.92 0-94.41 31.62-43.49 31.62-70.49 88.38h-51.63q-25.94-56-69.64-88-43.69-32-94.35-32-64.69 0-106.06 41.87-41.37 41.87-41.37 107.54 0 38.46 15.37 77.74 15.36 39.28 53.64 89.39 38.27 50.12 103.68 115.76 65.4 65.64 164.8 157.16Zm.6-294.85Z",
    600: "m479.43-101.78-50.6-45.48Q321.36-246.08 251.4-317.65q-69.97-71.57-111.53-128.2Q98.3-502.48 81.8-548.89q-16.5-46.41-16.5-94.17 0-96.41 64.55-161.02 64.55-64.62 159.58-64.62 56.6 0 104.74 25.31 48.13 25.3 85.26 74.04 43.14-51.74 89.59-75.54 46.45-23.81 100.41-23.81 96 0 160.63 64.63Q894.7-739.43 894.7-643q0 47.68-16.5 93.82-16.5 46.14-58.07 102.77-41.56 56.63-111.74 128.54-70.17 71.92-177.78 170.61l-51.18 45.48Zm-.28-104.44q100.96-92.99 165.77-158.65 64.82-65.65 102.75-114.8 37.94-49.16 52.87-87.53 14.94-38.37 14.94-75.64 0-63.9-40.79-105.27t-104.76-41.37q-50.1 0-93.1 31.78-43 31.79-70 88.22h-55.22q-25.86-56-69.33-88t-92.98-32q-63.19 0-103.7 41.01-40.51 41-40.51 105.79 0 38.16 15.18 77.14 15.18 38.98 53.15 88.56 37.97 49.59 102.56 114.74 64.59 65.15 163.17 156.02Zm1.42-291.91Z",
    700: "m479-87-58-52Q312.23-239.12 241.62-311.56 171-384 129-441.5t-58.5-105Q54-594 54-643.1q0-101.22 67.66-169.06T289-880q56.29 0 104.14 24Q441-832 479-785q44-50 90.03-72.5Q615.07-880 669-880q101.38 0 169.19 67.87T906-643q0 48.97-16.5 95.99Q873-500 831-442.5 789-385 718.02-311.95 647.03-238.9 538-139l-59 52Zm-.5-124q100.74-93 165.12-158Q708-434 745.5-482.5t52-86.28q14.5-37.79 14.5-74.05 0-62.17-39.86-102.67T669.71-786q-49.01 0-91.36 32T509-666h-60q-25.75-56-68.93-88-43.18-32-91.13-32-61.21 0-100.58 39.86Q149-706.29 149-642.68q0 37.77 14.94 76.34t52.5 87.46Q254-430 317.5-365.5t161 154.5Zm2.5-288Z",
  } as const;
  const weights = [400, 500, 600, 700] as const;

  /** 굵기 눈금 일곱 칸(100~700)의 x. 손잡이는 넷째(400)에서 일곱째(700)로 간다. */
  const ticks = Array.from({ length: 7 }, (_, index) => 342 + index * 20);

  /** 늘릴 때 잡는 네 모서리. 마지막 자리(가운데 좌표)와, 늘리기 전 자리로 가는 거리. */
  const corners = [
    { x: 192, y: 134, from: "2px 2px" },
    { x: 272, y: 134, from: "-38px 2px" },
    { x: 192, y: 214, from: "2px -38px" },
    { x: 272, y: 214, from: "-38px -38px" },
  ];

  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
</script>

<figure class={["flex flex-col gap-4"]}>
  <div class={["scene aspect-[482/302] w-full"]} data-paused={paused || undefined}>
    <svg
      viewBox="-1 -1 482 302"
      aria-hidden="true"
      class={["block size-full fill-none stroke-surface-950-50"]}
    >
      <defs>
        {#each weights as weight (weight)}
          <symbol id={`${uid}-${weight}`} viewBox="0 -960 960 960">
            <path d={hearts[weight]} />
          </symbol>
        {/each}
      </defs>

      <!-- 창과 리본 -->
      <rect width="480" height="300" class={["fill-surface-50-950"]} />
      <rect x="52" y="40" width="272" height="260" class={["fill-surface-100-900 stroke-none"]} />
      <g class={["stroke-none"]}>
        <rect x="14" y="11" width="20" height="3" class={["fill-surface-300-700"]} />
        <rect x="44" y="11" width="20" height="3" class={["fill-surface-950-50"]} />
        <rect x="74" y="11" width="20" height="3" class={["fill-surface-300-700"]} />
        <rect x="104" y="11" width="20" height="3" class={["fill-surface-300-700"]} />
      </g>
      <path d="M44 18.5h20" />
      <g class={["stroke-surface-300-700"]}>
        <rect x="14" y="24" width="10" height="10" />
        <rect x="28" y="24" width="10" height="10" />
        <rect x="42" y="24" width="10" height="10" />
        <path d="M58.5 23v12" />
        <rect x="64" y="24" width="10" height="10" />
        <rect x="78" y="24" width="10" height="10" />
      </g>
      <rect x="452" y="22" width="14" height="14" class={["fill-surface-950-50 stroke-none"]} />
      <rect x="456" y="26" width="6" height="6" class={["stroke-surface-50-950"]} />
      <path d="M0 40h480M52 40v260M324 40v260" class={["stroke-surface-300-700"]} />

      <!-- 슬라이드 목록과 슬라이드 -->
      <rect x="10" y="52" width="32" height="18" class={["fill-surface-50-950"]} />
      <rect x="10" y="78" width="32" height="18" class={["stroke-surface-300-700"]} />
      <rect
        x="72"
        y="105"
        width="232"
        height="130"
        class={["fill-surface-50-950 stroke-surface-300-700"]}
      />
      <g class={["fill-surface-200-800 stroke-none"]}>
        <rect x="88" y="124" width="80" height="7" />
        <rect x="88" y="138" width="52" height="4" />
      </g>

      <!-- 작업창 머리줄: 검색칸, 기록, 도움말. 그 아래 세트 고르기와 칸 수(2·3·4칸, 4칸이 골라져 있다). -->
      <rect x="336" y="52" width="94" height="18" class={["fill-surface-50-950"]} />
      <circle cx="346" cy="60.5" r="3.5" />
      <path d="M348.6 63.1l2.9 2.9" />
      <rect
        x="357"
        y="59"
        width="26"
        height="3"
        class={["m typed fill-surface-950-50 stroke-none"]}
      />
      <rect x="432" y="52" width="17" height="18" class={["stroke-surface-300-700"]} />
      <circle cx="440.5" cy="61" r="4.5" />
      <path d="M440.5 58.5v2.5l1.8 1.2" />
      <rect x="451" y="52" width="17" height="18" class={["stroke-surface-300-700"]} />
      <circle cx="459.5" cy="61" r="4.5" />
      <path d="M458.2 59.8a1.4 1.4 0 1 1 1.9 1.3c-.4.2-.6.5-.6.9" />
      <rect x="336" y="74" width="92" height="12" class={["stroke-surface-300-700"]} />
      <g class={["fill-surface-950-50 stroke-none"]}>
        <rect x="340" y="77" width="6" height="6" />
        <rect x="350" y="78.5" width="30" height="3" />
      </g>
      <path d="M418 78.5l2.5 2.5 2.5-2.5" />
      <rect x="430" y="74" width="12" height="12" class={["stroke-surface-300-700"]} />
      <rect x="443" y="74" width="12" height="12" class={["stroke-surface-300-700"]} />
      <rect x="456" y="74" width="12" height="12" class={["fill-surface-950-50 stroke-none"]} />
      <path d="M434 77.5v5M438 77.5v5M446 77.5v5M449 77.5v5M452 77.5v5" />
      <path
        d="M458.4 77.5v5M460.8 77.5v5M463.2 77.5v5M465.6 77.5v5"
        class={["stroke-surface-50-950"]}
      />

      <!-- 작업창: 아이콘 격자 네 칸 두 줄. 윗줄 둘째 칸이 하트다. -->
      <path
        d="M336 90h132v66H336zM369 90v66M402 90v66M435 90v66M336 123h132"
        class={["stroke-surface-300-700"]}
      />
      <g stroke-width="1.5" class={["glyph"]}>
        <circle cx="352.5" cy="106.5" r="6" />
        <rect x="412.5" y="100.5" width="12" height="12" />
        <path d="M451.5 99.5l7 13h-14z" />
        <path d="M352.5 133.5v12M346.5 139.5h12" />
        <path d="M385.5 132.5l7 7-7 7-7-7z" />
        <path d="M411.5 144.5l5-6 4 4 5-7" />
        <circle cx="451.5" cy="139.5" r="6" />
        <circle cx="451.5" cy="139.5" r="1.5" class={["fill-surface-950-50"]} />
      </g>
      <use
        href={`#${uid}-400`}
        x="376.5"
        y="97.5"
        width="18"
        height="18"
        class={["fill-surface-950-50 stroke-none"]}
      />
      <rect
        x="369"
        y="90"
        width="33"
        height="33"
        class={["m picked fill-surface-950-50 stroke-none"]}
      />
      {#each weights as weight (weight)}
        <use
          href={`#${uid}-${weight}`}
          x="376.5"
          y="97.5"
          width="18"
          height="18"
          class={["m", `w${weight}`, "fill-surface-50-950 stroke-none"]}
        />
      {/each}

      <!-- 넣기 판: 미리보기(늘 밝은 바탕)와 이름·색, 배경 고르기, 스타일과 채움, 굵기 눈금, 넣기|복사 반반 -->
      <rect
        x="336"
        y="160"
        width="65"
        height="36"
        class={["fill-surface-50 stroke-surface-300-700"]}
      />
      {#each weights as weight (weight)}
        <use
          href={`#${uid}-${weight}`}
          x="359.5"
          y="169"
          width="18"
          height="18"
          class={["m", `w${weight}`, "fill-surface-950 stroke-none"]}
        />
      {/each}
      <rect x="403" y="160" width="65" height="17" class={["stroke-surface-300-700"]} />
      <rect
        x="408"
        y="167"
        width="22"
        height="3"
        class={["m picked fill-surface-950-50 stroke-none"]}
      />
      <rect x="403" y="179" width="65" height="17" class={["stroke-surface-300-700"]} />
      <rect x="408" y="186" width="5" height="3" class={["fill-surface-700-300 stroke-none"]} />
      <rect x="456" y="183.5" width="8" height="8" class={["fill-surface-950-50 stroke-none"]} />

      <rect x="340" y="199" width="14" height="14" />
      <rect x="356" y="199" width="14" height="14" class={["stroke-surface-300-700"]} />
      <rect x="372" y="199" width="14" height="14" class={["stroke-surface-300-700"]} />
      <rect x="388" y="199" width="14" height="14" class={["stroke-surface-300-700"]} />
      <g class={["stroke-surface-700-300"]}>
        <path d="M343 210l8-8" />
        <rect x="359" y="202" width="8" height="8" />
        <rect x="375" y="202" width="8" height="8" rx="2" />
        <circle cx="395" cy="206" r="4" />
      </g>
      <rect x="456" y="202" width="8" height="8" class={["stroke-surface-300-700"]} />

      <rect x="336" y="216" width="65" height="12" class={["stroke-surface-300-700"]} />
      <rect x="340" y="220.5" width="24" height="3" class={["fill-surface-700-300 stroke-none"]} />
      <path d="M392 220.5l2.5 2.5 2.5-2.5" />
      <rect x="456" y="218" width="8" height="8" class={["stroke-surface-300-700"]} />

      <rect
        x="342"
        y="239"
        width="120"
        height="2"
        class={["fill-[light-dark(var(--color-surface-500),var(--color-surface-400))] stroke-none"]}
      />
      <rect
        x="342"
        y="239"
        width="120"
        height="2"
        class={["m filled fill-surface-950-50 stroke-none"]}
      />
      <path
        d={ticks.map((x) => `M${x} 246v4`).join("")}
        class={["stroke-[light-dark(var(--color-surface-500),var(--color-surface-400))]"]}
      />
      <rect
        x="459"
        y="230"
        width="6"
        height="20"
        class={["m thumb fill-surface-950-50 stroke-none"]}
      />

      <rect x="336" y="258" width="65" height="22" class={["fill-surface-950-50 stroke-none"]} />
      <path
        d="M7 5.5H1.5v12h17v-12H13M10 1v11.5M6.5 9l3.5 3.5L13.5 9"
        transform="translate(361.5 262.5) scale(0.7)"
        stroke-width="1.5"
        class={["stroke-surface-50-950"]}
      />
      <rect x="403" y="258" width="65" height="22" class={["stroke-surface-300-700"]} />
      <rect x="430" y="265.5" width="7" height="8" />
      <path d="M433 263.5h6.5v8" />

      <!-- 두 번 누름. 먹 칸과 종이 위 어디서나 보이게 바탕과 반대 색으로 그린다. -->
      <circle
        cx="392"
        cy="114"
        r="9"
        stroke-width="1.5"
        class={["m ring ring-1 stroke-surface-50"]}
      />
      <circle
        cx="392"
        cy="114"
        r="9"
        stroke-width="1.5"
        class={["m ring ring-2 stroke-surface-50"]}
      />

      <!-- 슬라이드에 들어간 아이콘과 늘리는 틀 -->
      <use
        href={`#${uid}-700`}
        x="196"
        y="138"
        width="36"
        height="36"
        class={["m placed fill-surface-950-50 stroke-none"]}
      />
      <rect x="194" y="136" width="40" height="40" class={["m frame"]} />
      {#each corners as corner (corner.from)}
        <rect
          x={corner.x - 2.5}
          y={corner.y - 2.5}
          width="5"
          height="5"
          style:--from={corner.from}
          class={["m corner fill-surface-50-950"]}
        />
      {/each}

      <!-- 손 -->
      <path
        d="M0 0v16l4.2-3.8 2.8 6.2 2.6-1.1-2.7-6.1h5.5z"
        stroke-linejoin="round"
        class={["m cursor fill-surface-950-50 stroke-surface-50-950"]}
      />
    </svg>
  </div>
  <figcaption class={["flex items-start justify-between gap-4"]}>
    <p class={["max-w-md text-sm text-surface-700-300"]}>
      {t("hero.motion")}
    </p>
    <button
      type="button"
      class={[
        "h-9 shrink-0 border border-surface-950-50 px-3 text-sm hover:bg-surface-100-900 motion-reduce:hidden",
        focusRing,
      ]}
      onclick={() => (paused = !paused)}
    >
      {paused ? t("motion.resume") : t("motion.pause")}
    </button>
  </figcaption>
</figure>

<style>
  /* 화면에서 멀리 벗어나면 그리기를 건너뛴다. 높이는 aspect-ratio가 정하므로 자리를 따로 잡지 않는다. */
  .scene {
    content-visibility: auto;
  }

  svg * {
    vector-effect: non-scaling-stroke;
  }

  /*
    아래 값은 모두 마지막 장면이다. 움직임 줄이기 설정이면 이 장면에서 멈춰 있다. 움직임은 그 설정이 없을 때만 붙이고,
    모두 같은 8초 시간축을 나눠 쓰므로 함께 멈추고 함께 돈다.
  */
  .typed {
    transform-origin: 357px 60.5px;
  }
  .w400,
  .w500,
  .w600,
  .ring {
    opacity: 0;
  }
  .filled {
    transform-origin: 342px 240px;
  }
  .ring {
    transform-origin: 392px 114px;
    mix-blend-mode: difference;
  }
  .placed {
    transform-origin: 196px 138px;
    scale: 2;
  }
  .frame {
    transform-origin: 196px 138px;
    scale: 2;
  }
  .cursor {
    translate: 272px 214px;
  }

  @media (prefers-reduced-motion: no-preference) {
    /* 축약형(animation: 8s ...)은 이름이 없어 빌드의 CSS 압축이 animation: none으로 줄이므로 풀어 쓴다. */
    .m {
      animation-duration: 8s;
      animation-timing-function: ease-in-out;
      animation-iteration-count: infinite;
    }
    .typed {
      animation-name: typed;
    }
    .picked {
      animation-name: picked;
    }
    .w400 {
      animation-name: w400;
    }
    .w500 {
      animation-name: w500;
    }
    .w600 {
      animation-name: w600;
    }
    .w700 {
      animation-name: w700;
    }
    .filled {
      animation-name: filled;
    }
    .thumb {
      animation-name: thumb;
    }
    .ring-1 {
      animation-name: ring-1;
      animation-timing-function: ease-out;
    }
    .ring-2 {
      animation-name: ring-2;
      animation-timing-function: ease-out;
    }
    .placed {
      animation-name: placed;
    }
    .frame {
      animation-name: frame;
    }
    .corner {
      animation-name: corner;
    }
    .cursor {
      animation-name: cursor;
    }
  }

  [data-paused] .m {
    animation-play-state: paused;
  }

  /* 0~12%: 검색어를 친다. 다섯 글자를 끊어 친다. */
  @keyframes typed {
    0%,
    3% {
      scale: 0 1;
      animation-timing-function: steps(5, end);
    }
    12%,
    94% {
      scale: 1 1;
    }
    97%,
    100% {
      scale: 0 1;
    }
  }

  /* 21%: 하트 칸을 누르면 칸이 먹 면으로 찬다. */
  @keyframes picked {
    0%,
    20.5% {
      opacity: 0;
    }
    21%,
    94% {
      opacity: 1;
    }
    97%,
    100% {
      opacity: 0;
    }
  }

  /* 34~45%: 손잡이를 끄는 동안 눈금을 넘을 때마다 칸 안의 하트가 한 단계씩 굵어진다. */
  @keyframes w400 {
    0%,
    20.5% {
      opacity: 0;
    }
    21%,
    35.8% {
      opacity: 1;
    }
    35.9%,
    100% {
      opacity: 0;
    }
  }
  @keyframes w500 {
    0%,
    35.8% {
      opacity: 0;
    }
    35.9%,
    39.5% {
      opacity: 1;
    }
    39.6%,
    100% {
      opacity: 0;
    }
  }
  @keyframes w600 {
    0%,
    39.5% {
      opacity: 0;
    }
    39.6%,
    43.2% {
      opacity: 1;
    }
    43.3%,
    100% {
      opacity: 0;
    }
  }
  @keyframes w700 {
    0%,
    43.2% {
      opacity: 0;
    }
    43.3%,
    94% {
      opacity: 1;
    }
    97%,
    100% {
      opacity: 0;
    }
  }
  @keyframes thumb {
    0%,
    35.8% {
      translate: -60px 0;
    }
    35.9%,
    39.5% {
      translate: -40px 0;
    }
    39.6%,
    43.2% {
      translate: -20px 0;
    }
    43.3%,
    94% {
      translate: 0 0;
    }
    98%,
    100% {
      translate: -60px 0;
    }
  }
  @keyframes filled {
    0%,
    35.8% {
      scale: 0.5 1;
    }
    35.9%,
    39.5% {
      scale: 0.667 1;
    }
    39.6%,
    43.2% {
      scale: 0.833 1;
    }
    43.3%,
    94% {
      scale: 1 1;
    }
    98%,
    100% {
      scale: 0.5 1;
    }
  }

  /* 57%, 59.5%: 두 번 누른다. */
  @keyframes ring-1 {
    0%,
    56.9% {
      opacity: 0;
      scale: 0.6;
    }
    57% {
      opacity: 1;
      scale: 0.6;
    }
    61%,
    100% {
      opacity: 0;
      scale: 2.2;
    }
  }
  @keyframes ring-2 {
    0%,
    59.4% {
      opacity: 0;
      scale: 0.6;
    }
    59.5% {
      opacity: 1;
      scale: 0.6;
    }
    63.5%,
    100% {
      opacity: 0;
      scale: 2.2;
    }
  }

  /* 62~71%: 하트가 칸에서 슬라이드로 들어간다. 75~86%: 모서리를 끌어 두 배로 늘린다. */
  @keyframes placed {
    0%,
    61.9% {
      opacity: 0;
      translate: 180.5px -40.5px;
      scale: 0.5;
    }
    62% {
      opacity: 1;
      translate: 180.5px -40.5px;
      scale: 0.5;
    }
    71%,
    75% {
      opacity: 1;
      translate: 0 0;
      scale: 1;
    }
    86%,
    94% {
      opacity: 1;
      translate: 0 0;
      scale: 2;
    }
    97% {
      opacity: 0;
      translate: 0 0;
      scale: 2;
    }
    100% {
      opacity: 0;
      translate: 180.5px -40.5px;
      scale: 0.5;
    }
  }
  @keyframes frame {
    0%,
    71% {
      opacity: 0;
      scale: 1;
    }
    72%,
    75% {
      opacity: 1;
      scale: 1;
    }
    86%,
    94% {
      opacity: 1;
      scale: 2;
    }
    97% {
      opacity: 0;
      scale: 2;
    }
    100% {
      opacity: 0;
      scale: 1;
    }
  }
  @keyframes corner {
    0%,
    71% {
      opacity: 0;
      translate: var(--from);
    }
    72%,
    75% {
      opacity: 1;
      translate: var(--from);
    }
    86%,
    94% {
      opacity: 1;
      translate: 0 0;
    }
    97% {
      opacity: 0;
      translate: 0 0;
    }
    100% {
      opacity: 0;
      translate: var(--from);
    }
  }

  /* 손: 검색 줄 → 하트 칸 → 굵기 손잡이 → 하트 칸 → 슬라이드 모서리. 누를 때 잠깐 작아진다. */
  @keyframes cursor {
    0%,
    12% {
      translate: 420px 64px;
      scale: 1;
    }
    20% {
      translate: 392px 114px;
      scale: 1;
    }
    20.6% {
      scale: 0.85;
    }
    21.4% {
      scale: 1;
    }
    24% {
      translate: 392px 114px;
    }
    32%,
    34% {
      translate: 402px 242px;
      animation-timing-function: linear;
    }
    45%,
    48% {
      translate: 462px 242px;
    }
    55%,
    57% {
      translate: 392px 114px;
      scale: 1;
    }
    57.4% {
      scale: 0.85;
    }
    57.8%,
    59.5% {
      scale: 1;
    }
    59.9% {
      scale: 0.85;
    }
    60.3% {
      scale: 1;
    }
    62% {
      translate: 392px 114px;
    }
    72%,
    75% {
      translate: 234px 176px;
    }
    86%,
    94% {
      translate: 272px 214px;
    }
    100% {
      translate: 420px 64px;
      scale: 1;
    }
  }
</style>
