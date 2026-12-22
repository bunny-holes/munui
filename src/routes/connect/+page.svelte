<!-- AI 앱에 무늬를 잇는 법. MCP 주소(/mcp)를 브라우저로 열어도 여기로 온다. 앱의 단추 이름은 각 회사의 안내에서 확인한 것만 적는다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { iconSets } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";
  import DocumentPage from "../DocumentPage.view.svelte";
  import Glyph from "../Glyph.view.svelte";
  import PageHead from "../PageHead.view.svelte";

  const address = "https://munui.xiyo.dev/mcp";
  const claudeCode = `claude mcp add --transport http munui ${address}`;
  const link = "text-primary-700-300 underline underline-offset-4";
  const heading = "pt-4 text-xl font-bold";
  const focusRing = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-surface-500";

  const apps = $derived([
    {
      name: "Claude",
      steps: [t("connect.claudeStep1"), t("connect.claudeStep2"), t("connect.claudeStep3")],
      open: "https://claude.ai/customize/connectors",
      note: t("connect.claudeNote"),
    },
    {
      name: "ChatGPT",
      steps: [t("connect.chatgptStep1"), t("connect.chatgptStep2"), t("connect.chatgptStep3")],
      note: t("connect.chatgptNote"),
    },
  ]);
  const asks = $derived([t("connect.ask1"), t("connect.ask2"), t("connect.ask3")]);
  const abilities = $derived([
    t("connect.can1", { sets: iconSets.length }),
    t("connect.can2"),
    t("connect.can3"),
    t("connect.can4"),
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

<PageHead title={t("connect.title")} description={t("connect.lead")} path="/connect" />

<DocumentPage title={t("connect.title")}>
  <p>{t("connect.lead")}</p>
  <h2 class={[heading]}>{t("connect.address")}</h2>
  {@render line(address, t("connect.copy"))}
  <p role="status" class={["sr-only"]}>{copied ? t("copy.toast") : ""}</p>

  {#each apps as app (app.name)}
    <h2 class={[heading]}>{app.name}</h2>
    <ol class={["flex flex-col divide-y divide-surface-200-800 border-y border-surface-200-800"]}>
      {#each app.steps as step, index (step)}
        <li class={["flex gap-4 py-3"]}>
          <span aria-hidden="true" class={["font-semibold text-surface-700-300 tabular-nums"]}>
            {index + 1}
          </span>
          <span>
            {step}
            {#if index === 0 && app.open}
              <a class={[link]} href={app.open} target="_blank" rel="noopener noreferrer">
                {t("connect.openConnectors")}
              </a>
            {/if}
          </span>
        </li>
      {/each}
    </ol>
    <p class={["text-sm text-surface-700-300"]}>{app.note}</p>
  {/each}

  <h2 class={[heading]}>{t("connect.code")}</h2>
  <p>{t("connect.codeBody")}</p>
  {@render line(claudeCode, t("connect.codeCopy"))}

  <h2 class={[heading]}>{t("connect.others")}</h2>
  <p>{t("connect.othersBody")}</p>

  <h2 class={[heading]}>{t("connect.ask")}</h2>
  <ul class={["flex flex-col gap-3"]}>
    {#each asks as ask (ask)}
      <li class={["border-s-2 border-surface-950-50 ps-4"]}>{ask}</li>
    {/each}
  </ul>

  <h2 class={[heading]}>{t("connect.can")}</h2>
  <ul class={["flex list-disc flex-col gap-2 pl-5"]}>
    {#each abilities as ability (ability)}
      <li>{ability}</li>
    {/each}
  </ul>

  <p class={["flex flex-wrap gap-x-4 border-t border-surface-200-800 pt-5 text-sm"]}>
    <a class={[link]} href={resolve("/privacy")}>{t("footer.privacy")}</a>
    <a class={[link]} href={resolve("/license")}>{t("footer.license")}</a>
    <a class={[link]} href={resolve("/suggestions")}>{t("page.suggestions")}</a>
  </p>
</DocumentPage>
