<!-- @component 작업창의 대화 상자. 브라우저의 dialog에 Skeleton의 dialog와 animate-dialog를 입힌다. 바깥을 누르거나 Esc, 닫기 단추로 닫는다. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph from "./Glyph.view.svelte";
  import { cell } from "./pane-classes.js";

  type Props = {
    title: string;
    children: Snippet;
    /** 제목과 닫기 사이에 두는 단추. */
    tools?: Snippet;
    /** 거를 때마다 높이가 바뀌는 내용이면 높이를 고정해 창이 위아래로 뛰지 않게 한다. */
    tall?: boolean;
    onclose?: () => void;
  };
  let { title, children, tools, tall = false, onclose }: Props = $props();

  const id = $props.id();
  let box = $state<HTMLDialogElement>();
  export const open = (): void => box?.showModal();
  export const close = (): void => box?.close();
</script>

<dialog
  bind:this={box}
  closedby="any"
  aria-labelledby={id}
  class={[
    "m-0 dialog max-h-[calc(100dvh-2rem)] animate-dialog overflow-y-auto border border-line-structure bg-surface-50-950 p-0 text-surface-950-50 shadow-xl open:block motion-reduce:transition-none",
    "[--anim-duration:150ms] [--dialog-backdrop:rgb(0_0_0/0.4)] [--dialog-max-width:24rem] [--dialog-width:calc(100%-1.5rem)]",
    tall && "[--dialog-height:min(44rem,calc(100dvh-2rem))]",
  ]}
  onclick={(event) => {
    // closedby를 모르는 Safari(Mac의 PowerPoint)에서도 바깥을 누르면 닫는다.
    if (event.target === box) box.close();
  }}
  {onclose}
>
  <header
    class={[
      "sticky top-0 z-10 flex h-11 items-stretch border-b border-line-structure bg-surface-50-950",
    ]}
  >
    <h2 {id} class={["flex flex-1 items-center px-3 text-sm font-semibold"]}>{title}</h2>
    {@render tools?.()}
    <button
      type="button"
      aria-label={t("close")}
      title={t("close")}
      class={["w-11 border-s border-line-division", cell]}
      onclick={close}
    >
      <Glyph name="close" />
    </button>
  </header>
  {@render children()}
</dialog>
