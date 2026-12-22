<!-- @component 연결 안내에서 앱 화면을 보이는 창. 실제 앱의 배치와 단추 이름을 따라 그리고, 색은 페이지의 밝기와 상관없이 그 앱의 것을 쓴다. 할 일은 곁의 글이 말하므로 낭독하지 않는다. -->
<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = { title: string; tone: "light" | "dark" | "terminal"; children: Snippet };
  let { title, tone, children }: Props = $props();

  const tones = {
    light: "border-neutral-300 bg-white text-neutral-950",
    dark: "border-neutral-600 bg-neutral-900 text-neutral-100",
    terminal: "border-neutral-600 bg-neutral-950 text-neutral-200",
  };
  const bars = {
    light: "border-neutral-200 bg-neutral-100",
    dark: "border-neutral-800 bg-neutral-900",
    terminal: "border-neutral-800 bg-neutral-900",
  };
</script>

<div
  aria-hidden="true"
  class={["overflow-hidden rounded-lg border text-sm shadow-lg", tones[tone]]}
>
  <div class={["flex h-9 items-center justify-between border-b px-3 text-xs", bars[tone]]}>
    <span>{title}</span>
    <span class={["flex items-center gap-4"]}>
      <span class={["h-px w-2.5 bg-current"]}></span>
      <span class={["size-2.5 border border-current"]}></span>
      <span class={["text-base leading-none"]}>×</span>
    </span>
  </div>
  {@render children()}
</div>
