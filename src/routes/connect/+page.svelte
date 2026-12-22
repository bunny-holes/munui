<!-- AI 앱에 무늬를 잇는 법. MCP 주소(/mcp)를 브라우저로 열어도 여기로 온다. 앱의 단추 이름은 각 회사의 안내에서 확인한 것만 적는다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { t } from "#lib/shared/i18n/index.js";
  import DocumentPage from "../DocumentPage.view.svelte";
  import Glyph from "../Glyph.view.svelte";
  import InkIcon from "../InkIcon.view.svelte";
  import PageHead from "../PageHead.view.svelte";

  const address = "https://munui.xiyo.dev/mcp";
  const claudeCode = `claude mcp add --transport http munui ${address}`;
  const link = "text-primary-700-300 underline underline-offset-4";
  const heading = "pt-6 text-2xl font-bold tracking-tight";
  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";
  /** 그림의 바탕과, 앱 화면을 간추린 창. */
  const stage =
    "flex items-center justify-center overflow-hidden border border-surface-200-800 bg-surface-100-900 p-4";
  const windowBox = "w-full max-w-64 border border-surface-300-700 bg-surface-50-950 p-3 text-sm";
  /** 눌러야 할 곳. */
  const target = "bg-[#2256bb] font-semibold text-white ring-4 ring-[#2256bb]/25";
  const field = "truncate border border-surface-300-700 px-2 py-1.5 font-mono text-xs";
  const bubble =
    "w-fit rounded-2xl rounded-br-none bg-surface-950-50 px-4 py-2.5 text-surface-50-950";
  const slide =
    "flex aspect-video items-center gap-[8%] border border-surface-300-700 bg-white px-[8%] text-[#1f2a5c]";

  /** 말 한 번으로 만든 발표 자료 세 장. 실제로 Claude에 시켜 나온 결과를 따라 그렸다. */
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
      "flex w-full cursor-copy items-stretch border border-surface-950-50 text-left",
      focusRing,
    ]}
    onclick={() => copy(text)}
  >
    <code
      class={[
        "min-w-0 flex-1 bg-transparent px-4 py-3 text-sm break-all whitespace-pre-wrap text-surface-950-50",
      ]}
    >
      {text}
    </code>
    <span
      aria-hidden="true"
      class={[
        "flex shrink-0 items-center gap-1.5 bg-surface-950-50 px-4 text-sm font-semibold text-surface-50-950",
      ]}
    >
      <Glyph name={copied === text ? "check" : "copy"} />
      {copied === text ? t("copy.done") : t("copy.idle")}
    </span>
  </button>
{/snippet}

{#snippet step(index: number, text: string)}
  <p class={["flex items-baseline gap-2 pt-2 font-semibold"]}>
    <span aria-hidden="true" class={["text-surface-700-300 tabular-nums"]}>{index}</span>{text}
  </p>
{/snippet}

{#snippet slideOf(item: { icon: string; word: string })}
  <div class={[slide]}>
    <InkIcon name={item.icon} size="w-[34%] aspect-square" />
    <span class={["flex min-w-0 flex-1 flex-col gap-1.5"]}>
      <span class={["text-[0.625rem] leading-tight font-bold"]}>{item.word}</span>
      <span class={["h-1 w-full bg-[#cbd5e1]"]}></span>
      <span class={["h-1 w-4/5 bg-[#cbd5e1]"]}></span>
    </span>
  </div>
{/snippet}

<PageHead title={t("connect.title")} description={t("connect.lead")} path="/connect" />

<DocumentPage title={t("connect.title")}>
  <p class={["text-lg"]}>{t("connect.lead")}</p>

  <ol aria-label={t("connect.flow")} class={["grid gap-4 sm:grid-cols-3"]}>
    <li>
      <div>
        <div class={[stage, "h-56"]}>
          <p class={[bubble, "text-sm"]}>{t("connect.flowAsk")}</p>
        </div>
        {@render step(1, t("connect.flow1"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-56 flex-col gap-3"]}>
          {#each deck as item (item.icon)}
            <span
              class={[
                "flex w-full max-w-48 items-center gap-2 border border-surface-300-700 bg-surface-50-950 px-2 py-2 text-sm",
              ]}
            >
              <Glyph name="search" />
              <span class={["min-w-0 flex-1 truncate"]}>{item.word}</span>
              <InkIcon name={item.icon} />
            </span>
          {/each}
        </div>
        {@render step(2, t("connect.flow2"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-56 flex-col gap-2"]}>
          {#each deck as item (item.icon)}
            <div class={["w-30"]}>{@render slideOf(item)}</div>
          {/each}
        </div>
        {@render step(3, t("connect.flow3"))}
      </div>
    </li>
  </ol>

  <h2 class={[heading]}>{t("connect.ask")}</h2>
  <ul class={["grid gap-4 sm:grid-cols-2"]}>
    {#each [t("connect.ask1"), t("connect.ask2"), t("connect.ask3"), t("connect.ask4")] as ask, index (ask)}
      <li class={["flex flex-col gap-4 border border-surface-200-800 p-4"]}>
        <p class={[bubble, "ms-auto text-sm"]}>{ask}</p>
        <div aria-hidden="true" class={["flex h-24 items-center gap-5"]}>
          {#if index === 0}
            {#each ["savings", "money_off", "trending_down", "energy_savings_leaf"] as icon (icon)}
              <InkIcon name={icon} size="size-11" />
            {/each}
          {:else if index === 1}
            <span
              class={[
                "flex size-20 items-center justify-center rounded-full bg-[#1f2a5c] text-white",
              ]}
            >
              <InkIcon name="savings" size="size-12" />
            </span>
          {:else if index === 2}
            <img
              src="/sample-photo.jpg"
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
  <p class={["text-sm text-surface-700-300"]}>{t("connect.tip")}</p>

  <h2 class={[heading]}>{t("connect.once")}</h2>
  {@render line(address, t("connect.copy"))}
  <p role="status" class={["sr-only"]}>{copied ? t("copy.toast") : ""}</p>

  <h3 class={["flex flex-wrap items-baseline justify-between gap-x-4 pt-2 text-xl font-bold"]}>
    Claude
    <a
      class={[link, "text-base font-normal"]}
      href="https://claude.ai/customize/connectors"
      target="_blank"
      rel="noopener noreferrer"
    >
      {t("connect.openConnectors")}
    </a>
  </h3>
  <ol class={["grid gap-4 sm:grid-cols-2"]}>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox]}>
            <div class={["flex items-center justify-between"]}>
              <span class={["font-semibold"]}>{t("connect.uiConnectors")}</span>
              <span class={["px-2 py-1", target]}>{t("connect.uiAdd")}</span>
            </div>
            <div class={["mt-3 h-2 bg-surface-200-800"]}></div>
            <div class={["mt-2 h-2 w-2/3 bg-surface-200-800"]}></div>
          </div>
        </div>
        {@render step(1, t("connect.claude1"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox, "flex flex-col gap-3"]}>
            <span class={["font-semibold"]}>{t("connect.uiCustom")}</span>
            <span class={[field, "ring-4 ring-[#2256bb]/25"]}>{address}</span>
          </div>
        </div>
        {@render step(2, t("connect.claude2"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox, "flex flex-col gap-4"]}>
            <span class={["flex items-center gap-2"]}>
              <span class={["size-4 rounded-full border-[5px] border-[#2256bb] bg-white"]}></span>
              {t("connect.uiNoSignIn")}
            </span>
            <span class={["self-end px-3 py-1", target]}>{t("connect.uiSave")}</span>
          </div>
        </div>
        {@render step(3, t("connect.claude3"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox, "flex flex-col gap-3"]}>
            <span class={["flex items-center justify-between"]}>
              <span class={["flex items-center gap-2"]}>
                <img src="/icons/icon.svg" alt="" class={["size-5"]} />munui
              </span>
              <span class={["flex h-5 w-9 justify-end rounded-full bg-[#2256bb] p-0.5"]}>
                <span class={["size-4 rounded-full bg-white"]}></span>
              </span>
            </span>
            <span class={["flex items-center gap-2 border-t border-surface-200-800 pt-3"]}>
              <span class={["flex size-7 items-center justify-center rounded-full", target]}>
                +
              </span>
              <span class={["h-7 flex-1 border border-surface-300-700"]}></span>
            </span>
          </div>
        </div>
        {@render step(4, t("connect.claude4"))}
      </div>
    </li>
  </ol>
  <p class={["text-sm text-surface-700-300"]}>{t("connect.sketch")} {t("connect.claudeNote")}</p>

  <h3 class={["pt-2 text-xl font-bold"]}>ChatGPT</h3>
  <ol class={["grid gap-4 sm:grid-cols-2"]}>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox]}>
            <div class={["flex items-center justify-between"]}>
              <span class={["font-semibold"]}>Plugins</span>
              <span class={["flex size-7 items-center justify-center", target]}>+</span>
            </div>
            <div class={["mt-3 border border-surface-300-700 px-2 py-1.5"]}>
              Add custom MCP server
            </div>
          </div>
        </div>
        {@render step(1, t("connect.chatgpt1"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox, "flex flex-col gap-2"]}>
            <span class={["font-semibold"]}>Server URL</span>
            <span class={[field, "ring-4 ring-[#2256bb]/25"]}>{address}</span>
          </div>
        </div>
        {@render step(2, t("connect.chatgpt2"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox, "flex flex-col gap-4"]}>
            <span class={["flex items-center gap-2"]}>
              <span class={["size-4 rounded-full border-[5px] border-[#2256bb] bg-white"]}></span>
              No authentication
            </span>
            <span class={["self-end px-3 py-1", target]}>Create as a plugin</span>
          </div>
        </div>
        {@render step(3, t("connect.chatgpt3"))}
      </div>
    </li>
    <li>
      <div>
        <div aria-hidden="true" class={[stage, "h-44"]}>
          <div class={[windowBox, "flex items-center gap-2"]}>
            <span class={["px-1.5 py-0.5", target]}>@munui</span>
            <span class={["h-4 w-px bg-surface-950-50"]}></span>
          </div>
        </div>
        {@render step(4, t("connect.chatgpt4"))}
      </div>
    </li>
  </ol>
  <p class={["text-sm text-surface-700-300"]}>{t("connect.chatgptNote")}</p>

  <h3 class={["pt-2 text-xl font-bold"]}>{t("connect.code")}</h3>
  {@render line(claudeCode, t("connect.codeCopy"))}

  <h3 class={["pt-2 text-xl font-bold"]}>{t("connect.others")}</h3>
  <p>{t("connect.othersBody")}</p>

  <p class={["flex flex-wrap gap-x-4 border-t border-surface-200-800 pt-5 text-sm"]}>
    <a class={[link]} href={resolve("/privacy")}>{t("footer.privacy")}</a>
    <a class={[link]} href={resolve("/license")}>{t("footer.license")}</a>
    <a class={[link]} href={resolve("/suggestions")}>{t("page.suggestions")}</a>
  </p>
</DocumentPage>
