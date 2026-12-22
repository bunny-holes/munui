<!--
  @component 설치하기의 움직이는 그림. 터미널 창을 먹톤으로 줄여 설치 다섯 단계를 차례로 보인다.
  phase 0: 터미널 열기, 1: 명령어 복사(클립보드), 2: 붙여 넣기(Ctrl V), 3: 실행(Enter, 설치 메시지), 4: PowerPoint 다시 열기.
  단계는 소개 페이지가 정해 넘기고, 그림은 그 단계의 모습으로 옮겨 간다. 장식이라 화면 낭독기에는 숨긴다.
  좌표는 viewBox(480×200) 단위다. 글자 폭은 textLength로 고정해 붙여 넣는 자리와 커서가 글꼴과 상관없이 맞는다.
-->
<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import { stepPaths } from "./StepIcon.view.svelte";

  type Props = {
    platform: "windows" | "mac";
    command: string;
    /** 0~4. 지금 보이는 단계. */
    phase: number;
  };

  let { platform, command, phase }: Props = $props();

  /** 고정폭 글자 한 칸의 폭(글자 크기 11). */
  const cell = 6.4;
  const left = 34;
  const title = $derived(platform === "windows" ? "Windows PowerShell" : t("terminal.mac"));
  const prompt = $derived(platform === "windows" ? "PS C:\\>" : "~ %");
  const promptWidth = $derived(prompt.length * cell);
  const commandX = $derived(left + promptWidth + cell);
  const commandWidth = $derived(command.length * cell);
  const keys = $derived(
    phase === 2
      ? [platform === "windows" ? "Ctrl" : "⌘", "V"]
      : phase === 3
        ? [platform === "windows" ? "Enter" : "return"]
        : [],
  );
  /** 키 상자의 폭. 글자 수에 맞춘다. */
  const keyWidth = (key: string) => Math.max(26, key.length * 7 + 14);
</script>

<div class={["border border-surface-200-800 bg-surface-100-900 p-1 md:p-6"]}>
  <svg
    viewBox="0 0 480 200"
    aria-hidden="true"
    class={["mx-auto block w-full max-w-2xl fill-none stroke-surface-950-50 text-[11px]"]}
    data-phase={phase}
  >
    <!-- 터미널 창 -->
    <g class={["win t", phase === 4 && "dim"]}>
      <rect x="20" y="14" width="440" height="172" class={["fill-surface-950-50 stroke-none"]} />
      <rect x="20" y="14" width="440" height="20" class={["fill-surface-800-200 stroke-none"]} />
      <text x="30" y="28" class={["fill-surface-300-700 stroke-none text-[10px]"]}>{title}</text>
      <g class={["stroke-surface-400-600"]}>
        <path d="M416.5 24h8" />
        <rect x="430.5" y="20.5" width="7" height="7" />
        <path d="M443.5 20.5l7 7M450.5 20.5l-7 7" />
      </g>

      <g class={["fill-surface-50-950 stroke-none font-mono"]}>
        <text
          x={left}
          y="58"
          textLength={promptWidth}
          lengthAdjust="spacingAndGlyphs"
          opacity="0.6"
        >
          {prompt}
        </text>
        <!-- 붙여 넣는 자리: 들어오는 순간 잠깐 칠해 붙여 넣었음을 보인다. -->
        <rect
          x={commandX - 2}
          y="47"
          width={commandWidth + 4}
          height="15"
          class={["paste-mark t fill-surface-500", phase === 2 ? "on" : "off"]}
        />
        <text
          x={commandX}
          y="58"
          textLength={commandWidth}
          lengthAdjust="spacingAndGlyphs"
          class={["t", phase >= 2 && phase < 4 ? "on" : "off"]}
        >
          {command}
        </text>
      </g>

      <g class={["fill-surface-50-950 stroke-none t", phase === 3 ? "on" : "off"]}>
        <text x={left} y="84">무늬를 설치했습니다.</text>
        <text x={left} y="102">
          PowerPoint를 완전히 끄고 다시 연 뒤 홈 › 추가 기능에서 무늬를 누르세요.
        </text>
        <text
          x={left}
          y="128"
          textLength={promptWidth}
          lengthAdjust="spacingAndGlyphs"
          opacity="0.6"
          class={["font-mono"]}
        >
          {prompt}
        </text>
      </g>

      <!-- 커서 -->
      <rect
        x={phase === 3
          ? left + promptWidth + cell
          : phase === 2
            ? commandX + commandWidth + 2
            : commandX}
        y={phase === 3 ? 118 : 48}
        width="6"
        height="13"
        class={["cursor fill-surface-50-950 stroke-none"]}
      />
    </g>

    <!-- 클립보드: 복사한 명령이 들어 있다. -->
    <g class={["t", phase === 1 ? "on" : "off", phase === 1 && "pop"]}>
      <rect x="292" y="140" width="156" height="34" class={["fill-surface-50-950"]} />
      <svg x="302" y="148" width="18" height="18" viewBox="0 -960 960 960">
        <path d={stepPaths.content_copy} class={["fill-surface-950-50 stroke-none"]} />
      </svg>
      <text x="328" y="161" class={["fill-surface-950-50 stroke-none font-semibold"]}>
        {t("copy.done")}
      </text>
      <text
        x="368"
        y="161"
        class={["fill-surface-700-300 stroke-none font-mono text-[9px]"]}
        textLength="72"
        lengthAdjust="spacingAndGlyphs"
      >
        {command.slice(0, 16)}…
      </text>
    </g>

    <!-- 누르는 키 -->
    {#key phase}
      <g class={["keys", keys.length > 0 ? "on" : "off"]}>
        {#each keys as key, index (key)}
          {const x = $derived(
            left + keys.slice(0, index).reduce((sum, item) => sum + keyWidth(item) + 6, 0),
          )}
          <g class={["key"]}>
            <rect {x} y="140" width={keyWidth(key)} height="28" class={["fill-surface-50-950"]} />
            <path d={`M${x} 168.5h${keyWidth(key)}`} stroke-width="3" />
            <text
              x={x + keyWidth(key) / 2}
              y="158"
              text-anchor="middle"
              class={["fill-surface-950-50 stroke-none font-semibold"]}
            >
              {key}
            </text>
          </g>
        {/each}
      </g>
    {/key}

    <!-- PowerPoint 다시 열기 -->
    <g class={["t", phase === 4 ? "on" : "off"]}>
      <rect x="170" y="60" width="140" height="80" class={["fill-surface-50-950"]} />
      <svg x="226" y="70" width="28" height="28" viewBox="0 -960 960 960">
        <g class={["spin"]}>
          <path d={stepPaths.restart_alt} class={["fill-surface-950-50 stroke-none"]} />
        </g>
      </svg>
      <text
        x="240"
        y="122"
        text-anchor="middle"
        class={["fill-surface-950-50 stroke-none font-semibold"]}
      >
        {t("terminal.restart")}
      </text>
    </g>
  </svg>
</div>

<style>
  .t {
    transition:
      opacity 0.3s,
      translate 0.3s;
  }
  .on {
    opacity: 1;
  }
  .off {
    opacity: 0;
  }
  .dim {
    opacity: 0.15;
  }
  .pop {
    animation: pop 0.4s ease-out;
  }
  .paste-mark.on {
    opacity: 0.45;
  }
  .keys.on .key {
    animation: press 0.6s 0.8s ease-in-out;
  }
  @media (prefers-reduced-motion: no-preference) {
    .cursor {
      animation: blink 1s steps(1) infinite;
    }
    .spin {
      transform-box: view-box;
      transform-origin: 480px -440px;
      animation: spin 1.2s linear infinite;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .t,
    .pop,
    .keys.on .key {
      transition: none;
      animation: none;
    }
  }
  @keyframes blink {
    50% {
      opacity: 0;
    }
  }
  @keyframes pop {
    from {
      translate: 0 12px;
      opacity: 0;
    }
  }
  @keyframes press {
    40% {
      translate: 0 2px;
    }
  }
  @keyframes spin {
    to {
      rotate: -360deg;
    }
  }
</style>
