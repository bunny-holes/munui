<!-- @component 연결 안내에서 앱 화면을 보이는 창. 실제 앱의 배치와 단추 이름을 따라 그리고, 색은 페이지의 밝기와 상관없이 그 앱의 것을 쓴다. 할 일은 곁의 글이 말하므로 낭독하지 않는다. -->
<script lang="ts">
  import type { Snippet } from "svelte";

  type Props = { title: string; tone: "light" | "dark" | "terminal"; children: Snippet };
  let { title, tone, children }: Props = $props();

  const tones = {
    light: "border-[#c9c9c9] bg-white text-[#0d0d0d]",
    dark: "border-[#4a4a4a] bg-[#1a1a1a] text-[#f2f2f2]",
    terminal: "border-[#4a4a4a] bg-[#0c0c0c] text-[#e4e4e4]",
  };
  const bars = {
    light: "border-[#e3e3e3] bg-[#f3f3f3]",
    dark: "border-[#333] bg-[#222]",
    terminal: "border-[#333] bg-[#222]",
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
