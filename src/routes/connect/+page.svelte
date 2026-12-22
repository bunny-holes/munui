<!-- AI 앱에 무늬를 잇는 법. MCP 주소(/mcp)를 브라우저로 열어도 여기로 온다. 앱의 단추 이름은 각 회사의 안내에서 확인한 것만 적는다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import type { Snippet } from "svelte";
  import { t } from "#lib/shared/i18n/index.js";
  import AppWindow from "../AppWindow.view.svelte";
  import DocumentPage from "../DocumentPage.view.svelte";
  import Glyph from "../Glyph.view.svelte";
  import InkIcon from "../InkIcon.view.svelte";
  import PageHead from "../PageHead.view.svelte";

  const address = "https://munui.xiyo.dev/mcp";
  const codexCli = `codex mcp add munui --url ${address}`;
  const claudeCli = `claude mcp add --scope user --transport http munui ${address}`;
  /** 두 CLI가 실제로 찾은 아이콘. */
  const found = ["money_off", "savings", "trending_down", "energy_savings_leaf"];

  const link = "text-primary-700-300 underline underline-offset-4";
  const heading = "border-t border-line-hair pt-10 mt-4 text-2xl font-semibold tracking-tight";
  const part = "pt-2 text-xl font-semibold";
  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";
  /** 그림에서 눌러야 할 곳. */
  const spot = "ring-4 ring-blue-500";
  const bubble = "w-fit rounded-2xl rounded-br-sm border border-line-hair bg-plane px-4 py-2.5";
  const lightField = "rounded-md border border-neutral-300 px-3 py-2";
  const darkField = "rounded-md border border-neutral-600 bg-neutral-800 px-3 py-2";

  const deck = $derived([
    { icon: "savings", word: t("connect.word1") },
    { icon: "groups", word: t("connect.word2") },
    { icon: "shield", word: t("connect.word3") },
  ]);

  /** 방금 복사한 글. 그 단추를 잠깐 체크로 바꾼다. */
  let copied = $state<string | null>(null);
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function copy(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
    copied = text;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = null), 2400);
  }
</script>

{#snippet line(text: string, label: string)}
  <button
    type="button"
    aria-label={label}
    title={label}
    class={[
      "flex w-full cursor-copy items-stretch gap-2 rounded-lg border border-line-hair bg-plane p-1.5 text-left hover:border-line-structure",
      focusRing,
    ]}
    onclick={() => copy(text)}
  >
    <code
      class={[
        "min-w-0 flex-1 bg-transparent px-3 py-2 text-sm break-all whitespace-pre-wrap text-surface-950-50",
      ]}
    >
      {text}
    </code>
    <span
      aria-hidden="true"
      class={[
        "flex shrink-0 items-center gap-1.5 rounded-md border border-line-structure bg-surface-50-950 px-3 text-sm font-semibold",
      ]}
    >
      <Glyph name={copied === text ? "check" : "copy"} />
      {copied === text ? t("copy.done") : t("copy.idle")}
    </span>
  </button>
{/snippet}

{#snippet step(index: number, text: string)}
  <p class={["flex items-baseline gap-3 pb-3 text-lg font-semibold"]}>
    <span
      aria-hidden="true"
      class={[
        "flex size-7 shrink-0 items-center justify-center self-start rounded-full bg-accent-low text-sm text-accent tabular-nums",
      ]}
    >
      {index}
    </span>
    {text}
  </p>
{/snippet}

{#snippet settings(body: Snippet)}
  <div class={["flex min-h-64"]}>
    <div class={["hidden w-44 shrink-0 flex-col gap-1 bg-neutral-50 p-3 sm:flex"]}>
      <span class={["px-2 pb-2 font-semibold"]}>{t("connect.uiSettings")}</span>
      {#each [t("connect.uiGeneral"), t("connect.uiAppearance"), t("connect.uiPersonal"), t("connect.uiPlugins")] as item (item)}
        <span class={["px-2 py-1.5 text-neutral-600"]}>{item}</span>
      {/each}
      <span class={["rounded-md bg-neutral-200 px-2 py-1.5 font-semibold"]}>
        {t("connect.uiMcp")}
      </span>
    </div>
    <div class={["min-w-0 flex-1 p-5"]}>{@render body()}</div>
  </div>
{/snippet}

{#snippet mcpHead()}
  <p class={["text-lg font-semibold"]}>{t("connect.uiMcp")}</p>
  <p class={["pb-5 text-neutral-600"]}>{t("connect.uiMcpSub")}</p>
{/snippet}

{#snippet codexList()}
  {@render mcpHead()}
  <span
    class={["inline-block rounded-full border border-neutral-300 px-4 py-2 font-semibold", spot]}
  >
    + {t("connect.uiAddServer")}
  </span>
{/snippet}

{#snippet codexForm()}
  <p class={["pb-4 text-lg font-semibold"]}>{t("connect.uiConnectMcp")}</p>
  <div class={["flex flex-col gap-3"]}>
    <span class={["flex flex-col gap-1"]}>
      {t("connect.uiName")}
      <span class={[lightField]}>munui</span>
    </span>
    <span class={["flex flex-col gap-1"]}>
      {t("connect.uiType")}
      <span class={["flex w-fit rounded-md bg-neutral-200 p-1"]}>
        <span class={["px-3 py-1 text-neutral-600"]}>STDIO</span>
        <span class={["rounded bg-white px-3 py-1 font-semibold shadow"]}>
          {t("connect.uiHttp")}
        </span>
      </span>
    </span>
    <span class={["flex flex-col gap-1"]}>
      URL
      <span class={[lightField, "font-mono text-xs break-all"]}>{address}</span>
    </span>
    <span
      class={["mt-1 self-end rounded-full bg-neutral-950 px-5 py-2 font-semibold text-white", spot]}
    >
      {t("connect.uiSaveMcp")}
    </span>
  </div>
{/snippet}

{#snippet codexSaved()}
  {@render mcpHead()}
  <div class={["flex items-center justify-between rounded-md border border-neutral-300 px-4 py-3"]}>
    <span class={["font-semibold"]}>munui</span>
    <span class={["flex h-5 w-9 justify-end rounded-full bg-blue-500 p-0.5"]}>
      <span class={["size-4 rounded-full bg-white"]}></span>
    </span>
  </div>
  <span
    class={[
      "mt-5 inline-block rounded-full bg-neutral-950 px-5 py-2 font-semibold text-white",
      spot,
    ]}
  >
    {t("connect.uiRestart")}
  </span>
{/snippet}

{#snippet terminal(command: string, answer: string, app: string)}
  <AppWindow title={t("connect.terminal")} tone="terminal">
    <div
      class={["flex flex-col gap-1 p-4 font-mono text-xs leading-relaxed break-words sm:text-sm"]}
    >
      <p><span class={["text-green-400"]}>$</span> {command}</p>
      <p class={["text-neutral-400"]}>{answer}</p>
      <p class={["pt-3"]}><span class={["text-green-400"]}>$</span> {app}</p>
      <p class={["my-2 bg-neutral-800 px-3 py-2"]}>&gt; {t("connect.askNames")}</p>
      {#each found as name (name)}
        <p class={["flex items-center gap-3"]}>- {name} <InkIcon {name} size="size-5" /></p>
      {/each}
    </div>
  </AppWindow>
{/snippet}

<PageHead title={t("connect.title")} description={t("connect.lead")} path="/connect" />

<DocumentPage title={t("connect.title")}>
  <p class={["text-lg"]}>{t("connect.lead")}</p>

  <p class={[bubble, "ms-auto max-w-lg"]}>{t("connect.flowAsk")}</p>
  <div class={["grid gap-3 sm:grid-cols-3"]}>
    {#each deck as item, index (item.icon)}
      <img
        src={`/connect/s${index + 1}.png`}
        alt={t("connect.slideAlt", { word: item.word })}
        width="960"
        height="540"
        class={["h-auto w-full rounded-md border border-line-structure"]}
      />
    {/each}
  </div>
  <p class={["text-sm text-surface-600-400"]}>{t("connect.real")}</p>

  <h2 class={[heading]}>Codex</h2>
  <h3 class={[part]}>{t("connect.desktop")}</h3>
  <p class={["text-sm text-surface-600-400"]}>{t("connect.codexNote")} {t("connect.sketch")}</p>
  {@render line(address, t("connect.copy"))}
  <ol class={["flex flex-col gap-8 pt-2"]}>
    <li>
      {@render step(1, t("connect.codex1"))}
      <AppWindow title="ChatGPT" tone="light">{@render settings(codexList)}</AppWindow>
    </li>
    <li>
      {@render step(2, t("connect.codex2"))}
      <AppWindow title="ChatGPT" tone="light">{@render settings(codexForm)}</AppWindow>
    </li>
    <li>
      {@render step(3, t("connect.codex3"))}
      <AppWindow title="ChatGPT" tone="light">{@render settings(codexSaved)}</AppWindow>
    </li>
    <li>
      {@render step(4, t("connect.codex4"))}
      <AppWindow title="ChatGPT" tone="light">
        <div class={["flex flex-col gap-4 p-5"]}>
          <p class={["ms-auto max-w-[80%] rounded-2xl bg-neutral-100 px-4 py-2.5"]}>
            {t("connect.askNames")}
          </p>
          <p>{t("connect.answer")}</p>
          <div class={["flex flex-col gap-1.5"]}>
            {#each found as name (name)}
              <p class={["flex items-center gap-3"]}><InkIcon {name} size="size-6" />{name}</p>
            {/each}
          </div>
          <span
            class={[
              "mt-2 flex h-12 items-center justify-between rounded-full border border-neutral-300 px-4",
            ]}
          >
            <span class={["text-xl"]}>+</span>
            <span
              class={[
                "flex size-8 items-center justify-center rounded-full bg-neutral-950 text-white",
              ]}
            >
              ↑
            </span>
          </span>
        </div>
      </AppWindow>
    </li>
  </ol>

  <h3 class={[part, "pt-8"]}>{t("connect.cli")}</h3>
  <ol class={["flex flex-col gap-6"]}>
    <li>
      {@render step(1, t("connect.cli1"))}
      {@render line(codexCli, t("connect.codexCopy"))}
    </li>
    <li>
      {@render step(2, t("connect.cli2", { command: "codex" }))}
      {@render terminal(codexCli, "Added global MCP server 'munui'.", "codex")}
    </li>
  </ol>

  <h2 class={[heading]}>Claude</h2>
  <h3 class={[part, "flex flex-wrap items-baseline justify-between gap-x-4"]}>
    {t("connect.desktop")}
    <a
      class={[link, "text-base font-normal"]}
      href="https://claude.ai/customize/connectors"
      target="_blank"
      rel="noopener noreferrer"
    >
      {t("connect.openConnectors")}
    </a>
  </h3>
  <p class={["text-sm text-surface-600-400"]}>{t("connect.claudeNote")} {t("connect.sketch")}</p>
  {@render line(address, t("connect.copy"))}
  <ol class={["flex flex-col gap-8 pt-2"]}>
    <li>
      {@render step(1, t("connect.claude1"))}
      <AppWindow title="Claude" tone="dark">
        <div class={["flex min-h-44 flex-wrap items-start justify-between gap-4 p-5"]}>
          <span class={["text-lg font-semibold"]}>{t("connect.uiConnectors")}</span>
          <span class={["flex flex-col items-end gap-3"]}>
            <span
              class={["rounded-md bg-neutral-100 px-4 py-2 font-semibold text-neutral-900", spot]}
            >
              {t("connect.uiAdd")}
            </span>
            <span class={["rounded-lg border border-neutral-600 bg-neutral-800 p-2 shadow-lg"]}>
              <span class={["block rounded-md bg-neutral-700 px-3 py-2", spot]}>
                {t("connect.uiCustom")}
              </span>
            </span>
          </span>
        </div>
      </AppWindow>
    </li>
    <li>
      {@render step(2, t("connect.claude2"))}
      <AppWindow title="Claude" tone="dark">
        <div class={["bg-neutral-950 p-5"]}>
          <div
            class={[
              "mx-auto flex max-w-md flex-col gap-4 rounded-xl border border-neutral-600 bg-neutral-800 p-5",
            ]}
          >
            <span class={["text-lg font-semibold"]}>{t("connect.uiCustom")}</span>
            <span class={[darkField, "font-mono text-xs break-all"]}>{address}</span>
            <span
              class={[
                "self-end rounded-md bg-neutral-100 px-4 py-2 font-semibold text-neutral-900",
                spot,
              ]}
            >
              {t("connect.uiContinue")}
            </span>
          </div>
        </div>
      </AppWindow>
    </li>
    <li>
      {@render step(3, t("connect.claude3"))}
      <AppWindow title="Claude" tone="dark">
        <div class={["bg-neutral-950 p-5"]}>
          <div
            class={[
              "mx-auto flex max-w-md flex-col gap-4 rounded-xl border border-neutral-600 bg-neutral-800 p-5",
            ]}
          >
            <span class={["text-lg font-semibold"]}>{t("connect.uiCustom")}</span>
            <span class={[darkField]}>munui</span>
            <span>{t("connect.uiSignIn")}</span>
            <span class={["flex flex-wrap gap-2"]}>
              <span class={["rounded-md border border-neutral-600 px-3 py-1.5"]}>OAuth</span>
              <span class={["rounded-md border border-neutral-600 px-3 py-1.5"]}>
                {t("connect.uiApiKey")}
              </span>
              <span class={["rounded-md bg-neutral-600 px-3 py-1.5 font-semibold", spot]}>
                {t("connect.uiNoSignIn")}
              </span>
            </span>
            <span
              class={[
                "self-end rounded-md bg-neutral-100 px-4 py-2 font-semibold text-neutral-900",
                spot,
              ]}
            >
              {t("connect.uiSave")}
            </span>
          </div>
        </div>
      </AppWindow>
    </li>
    <li>
      {@render step(4, t("connect.claude4"))}
      <AppWindow title="Claude" tone="dark">
        <div class={["flex flex-col gap-3 p-5"]}>
          <div class={["flex flex-wrap items-end gap-2"]}>
            <span class={["rounded-lg border border-neutral-600 bg-neutral-800 p-2 shadow-lg"]}>
              <span class={["flex items-center gap-8 rounded-md bg-neutral-700 px-3 py-2"]}>
                {t("connect.uiConnectors")}<span>›</span>
              </span>
            </span>
            <span class={["rounded-lg border border-neutral-600 bg-neutral-800 p-2 shadow-lg"]}>
              <span class={["flex items-center gap-8 px-3 py-2"]}>
                munui
                <span class={["flex h-5 w-9 justify-end rounded-full bg-blue-500 p-0.5", spot]}>
                  <span class={["size-4 rounded-full bg-white"]}></span>
                </span>
              </span>
            </span>
          </div>
          <div class={["rounded-2xl border border-neutral-600 bg-neutral-800 p-4"]}>
            <p class={["pb-6"]}>{t("connect.ask1")}</p>
            <span class={["flex size-8 items-center justify-center rounded-md text-xl", spot]}>
              +
            </span>
          </div>
        </div>
      </AppWindow>
    </li>
  </ol>

  <h3 class={[part, "pt-8"]}>{t("connect.cli")}</h3>
  <ol class={["flex flex-col gap-6"]}>
    <li>
      {@render step(1, t("connect.cli1"))}
      {@render line(claudeCli, t("connect.claudeCopy"))}
    </li>
    <li>
      {@render step(2, t("connect.cli2", { command: "claude" }))}
      {@render terminal(
        claudeCli,
        `Added HTTP MCP server munui with URL: ${address} to user config`,
        "claude",
      )}
    </li>
  </ol>
  <p role="status" class={["sr-only"]}>{copied ? t("copy.toast") : ""}</p>

  <h2 class={[heading]}>{t("connect.ask")}</h2>
  <ul class={["grid gap-4 sm:grid-cols-2"]}>
    {#each [t("connect.ask1"), t("connect.ask2"), t("connect.ask3"), t("connect.ask4")] as ask, index (ask)}
      <li class={["flex flex-col gap-4 rounded-xl border border-line-hair p-5"]}>
        <p class={[bubble, "ms-auto text-sm"]}>{ask}</p>
        <div aria-hidden="true" class={["flex h-24 items-center gap-5"]}>
          {#if index === 0}
            {#each ["savings", "money_off", "trending_down", "energy_savings_leaf"] as icon (icon)}
              <InkIcon name={icon} size="size-11" />
            {/each}
          {:else if index === 1}
            <span
              class={[
                "flex size-20 items-center justify-center rounded-full bg-blue-950 text-white",
              ]}
            >
              <InkIcon name="savings" size="size-12" />
            </span>
          {:else if index === 2}
            <img
              src="/sample-photo.webp"
              alt=""
              loading="lazy"
              class={["h-24 w-40 object-cover object-top"]}
            />
          {:else}
            <ol class={["flex flex-col gap-2 text-sm"]}>
              {#each deck as item, at (item.icon)}
                <li class={["flex items-center gap-3"]}>
                  <InkIcon name={item.icon} size="size-6" />{at + 1}. {item.word}
                </li>
              {/each}
            </ol>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
  <p class={["text-sm text-surface-600-400"]}>{t("connect.tip")}</p>

  <h3 class={[part]}>{t("connect.others")}</h3>
  <p>{t("connect.othersBody")}</p>

  <p class={["flex flex-wrap gap-x-4 border-t border-line-hair pt-5 text-sm"]}>
    <a class={[link]} href={resolve("/privacy")}>{t("footer.privacy")}</a>
    <a class={[link]} href={resolve("/license")}>{t("footer.license")}</a>
    <a class={[link]} href={resolve("/suggestions")}>{t("page.suggestions")}</a>
  </p>
</DocumentPage>
