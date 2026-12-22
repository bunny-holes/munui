<!-- @component 사진 탭의 도움말: 고른 사진의 작가와 출처, 단축키, 사진 제공처. 좁은 작업창의 자리를 쓰지 않도록 출처는 모두 여기에 둔다. -->
<script lang="ts">
  import { photoSourceInfo, type Photo, type PhotoSource } from "#lib/entities/photo/index.js";
  import { t, type MessageKey } from "#lib/shared/i18n/index.js";
  import PaneDialog from "./PaneDialog.view.svelte";
  import { focus } from "./pane-classes.js";
  import Glyph, { type GlyphName } from "./Glyph.view.svelte";

  type Props = {
    selected: Photo | null;
    /** 고를 수 있는 제공처. */
    offered: PhotoSource[];
  };
  let { selected, offered }: Props = $props();

  let box = $state<ReturnType<typeof PaneDialog>>();
  export const open = (): void => box?.open();

  const shortcuts: readonly { glyph: GlyphName; keys: readonly string[]; label: MessageKey }[] =
    $derived([
      { glyph: "search", keys: ["/"], label: "keys.search" },
      { glyph: "pointer", keys: ["←", "↑", "→", "↓"], label: "photo.move" },
      { glyph: "insert", keys: ["Enter", t("keys.double")], label: "keys.insert" },
      { glyph: "close", keys: ["Esc"], label: "keys.clear" },
    ]);

  const heading = "px-3 pt-3 pb-1 text-xs text-surface-700-300";
</script>

<PaneDialog bind:this={box} title={t("help.title")}>
  {#if selected}
    <section aria-label={t("photo.picked")} class={["border-b border-line-division pb-3"]}>
      <h3 class={[heading]}>{t("photo.picked")}</h3>
      <p class={["flex flex-wrap gap-x-2 px-3 text-sm"]}>
        <a
          href={selected.authorUrl}
          target="_blank"
          rel="noopener noreferrer"
          class={["font-semibold underline", focus]}
        >
          {selected.author}
        </a>
        <a
          href={selected.pageUrl}
          target="_blank"
          rel="noopener noreferrer"
          class={["underline", focus]}
        >
          {photoSourceInfo[selected.source].name}
        </a>
        {#if selected.width}
          <span class={["text-surface-700-300 tabular-nums"]}>
            {selected.width}×{selected.height}
          </span>
        {/if}
      </p>
      {#if selected.credit}
        <p class={["px-3 pt-1 text-xs text-surface-700-300"]}>
          {t("photo.creditAdded", { credit: selected.credit })}
        </p>
      {/if}
    </section>
  {/if}

  <dl
    aria-label={t("keys.title")}
    class={[
      "grid grid-cols-[minmax(0,auto)_minmax(5rem,1fr)] gap-px border-b border-line-division bg-line-division text-xs *:flex *:min-h-9 *:items-center *:bg-surface-50-950 *:px-3 *:py-1.5",
    ]}
  >
    {#each shortcuts as shortcut (shortcut.label)}
      <dt class={["flex-wrap gap-2"]}>
        <Glyph name={shortcut.glyph} />
        {#each shortcut.keys as key (key)}
          <kbd
            class={[
              "flex h-5 min-w-5 items-center justify-center border border-surface-400-600 px-1 font-sans text-xs",
            ]}
          >
            {key}
          </kbd>
        {/each}
      </dt>
      <dd>{t(shortcut.label)}</dd>
    {/each}
  </dl>

  <section aria-label={t("photo.sources")} class={["pb-3"]}>
    <h3 class={[heading]}>{t("photo.sources")}</h3>
    <ul class={["flex flex-wrap gap-x-3 gap-y-1 px-3 text-xs"]}>
      {#each offered as id (id)}
        <li>
          <a
            href={photoSourceInfo[id].url}
            target="_blank"
            rel="noopener noreferrer"
            class={["underline", focus]}
          >
            {photoSourceInfo[id].name}
          </a>
        </li>
      {/each}
    </ul>
    <!-- Openverse의 이용 조건이 밝히라는 말이다. -->
    {#if offered.includes("openverse")}
      <p class={["px-3 pt-2 text-xs text-surface-700-300"]}>{t("photo.openverse")}</p>
    {/if}
  </section>
</PaneDialog>
