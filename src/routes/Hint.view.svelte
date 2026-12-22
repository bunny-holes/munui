<!--
  @component 심볼 단추의 이름을 바로 띄우는 도움말 풍선. 화면 어디서든 title이 있는 것을 가리키거나 키보드로 옮겨 가면 그 곁에
  뜬다(popover와 앵커). 둘을 모르는 브라우저에서는 브라우저의 title 툴팁을 그대로 쓴다. 화면 낭독기는 단추의 이름을 읽으므로 풍선은
  낭독하지 않는다.
-->
<script lang="ts">
  /** 가리키고 나서 뜨기까지(ms). 키보드로 옮기면 바로 뜬다. */
  const delay = 350;

  let box = $state<HTMLElement>();
  let text = $state("");
  let target: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const supported =
    typeof CSS !== "undefined" &&
    CSS.supports("position-area", "bottom") &&
    CSS.supports("anchor-name", "--hint");

  /** title을 거두어 브라우저의 툴팁이 겹쳐 뜨지 않게 하고, 물러날 때 돌려놓는다. */
  function show(from: EventTarget | null, wait: number): void {
    const next = from instanceof Element ? from.closest<HTMLElement>("[title]") : null;
    if (!supported || (target && from instanceof Node && target.contains(from))) return;
    hide();
    if (!next?.title) return;
    target = next;
    text = next.title;
    next.removeAttribute("title");
    next.style.setProperty("anchor-name", "--hint");
    timer = setTimeout(() => next.isConnected && box?.showPopover(), wait);
  }
  function hide(): void {
    clearTimeout(timer);
    if (box?.matches(":popover-open")) box.hidePopover();
    if (!target) return;
    if (!target.title) target.title = text;
    target.style.removeProperty("anchor-name");
    target = null;
  }
</script>

<svelte:document
  onpointerover={(event) => event.pointerType === "mouse" && show(event.target, delay)}
  onpointerdown={hide}
  onkeydowncapture={hide}
  onscrollcapture={hide}
  onfocusin={(event) => {
    if (event.target instanceof Element && event.target.matches(":focus-visible"))
      show(event.target, 0);
  }}
  onfocusout={hide}
/>

<div
  bind:this={box}
  popover="manual"
  aria-hidden="true"
  class={[
    "hint pointer-events-none max-w-56 preset-filled-surface-950-50 px-2 py-1 text-xs break-words",
  ]}
>
  {text}
</div>

<style>
  .hint {
    position-anchor: --hint;
    position-area: bottom;
    position-try-fallbacks: flip-block;
    inset: auto;
    margin: 4px;
  }
</style>
