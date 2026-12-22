<!--
  @component 소개 페이지 첫 화면의 그림. PowerPoint 창에서 무늬로 "비용 절감"을 찾아 고르면 슬라이드의 빈자리에 들어간다. 열 때 한
  번만 움직이고 멈춘다(움직임 줄이기 설정이면 다 들어간 모습). 작업창은 실제 배치(탭·검색, 세트, 격자, 이름·색, 넣기)를 따라 그린다.
  그림은 낭독하지 않고 같은 뜻을 설명 문장으로 둔다.
-->
<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import Glyph from "./Glyph.view.svelte";
  import InkIcon from "./InkIcon.view.svelte";

  const found = [
    "savings",
    "money_off",
    "trending_down",
    "energy_savings_leaf",
    "account_balance_wallet",
    "payments",
    "price_check",
    "sell",
    "percent",
    "receipt_long",
    "credit_card",
    "calculate",
    "account_balance",
    "currency_exchange",
    "monitoring",
    "shopping_bag",
    "bolt",
    "water_drop",
    "recycling",
    "content_cut",
  ];
  const results = $derived([
    {
      icon: "trending_up",
      name: t("samples.growth"),
      body: t("samples.growthBody"),
      figure: "+24%",
    },
    {
      icon: "sentiment_satisfied",
      name: t("samples.happy"),
      body: t("samples.happyBody"),
      figure: "4.8",
    },
    {
      icon: "savings",
      name: t("samples.saving"),
      body: t("samples.savingBody"),
      figure: "−18%",
      late: true,
    },
  ]);
</script>

<figure>
  <figcaption class={["sr-only"]}>{t("hero.figure")}</figcaption>
  <div
    aria-hidden="true"
    class={[
      "overflow-hidden rounded-xl border border-line-structure bg-surface-50-950 text-start shadow-[0_24px_48px_-28px_rgb(0_0_0/0.35)]",
    ]}
  >
    <div class={["flex h-10 items-center gap-5 border-b border-line-hair px-4 text-xs"]}>
      <span class={["text-surface-600-400"]}>{t("ribbon.home")}</span>
      <span class={["flex h-full items-center font-semibold shadow-[inset_0_-2px_0]"]}>
        {t("ribbon.insert")}
      </span>
      <span class={["ms-auto flex items-center gap-1.5 text-surface-600-400"]}>
        <img src="/icons/icon.svg" alt="" width="16" height="16" class={["size-4"]} />{t("brand")}
      </span>
    </div>
    <div class={["grid md:grid-cols-[minmax(0,1fr)_16rem]"]}>
      <div class={["dots flex items-center p-4 md:p-10"]}>
        <div class={["slide w-full rounded-md shadow-sm"]}>
          <div class={["flex items-baseline justify-between"]}>
            <p class={["text-[4.8cqi] leading-tight font-semibold tracking-tight"]}>
              {t("samples.results")}
            </p>
            <p class={["text-slide-note font-medium text-slate-600 tabular-nums"]}>2026</p>
          </div>
          <div class={["mt-[4cqi] grid flex-1 grid-cols-3 gap-[2cqi]"]}>
            {#each results as item (item.icon)}
              <div
                class={[
                  "flex flex-col rounded-[1.4cqi] p-[2.6cqi]",
                  item.late ? "bg-blue-900 text-white" : "bg-slate-100",
                ]}
              >
                <span class={["relative flex size-[9cqi]", item.late && "seat"]}>
                  <InkIcon
                    name={item.icon}
                    size={`size-full ${item.late ? "arrive" : "text-blue-900"}`}
                    weight={300}
                  />
                </span>
                <p
                  class={[
                    "mt-auto text-[7.4cqi] leading-none font-semibold tracking-tight tabular-nums",
                  ]}
                >
                  {item.figure}
                </p>
                <p class={["pt-[1.6cqi] text-[2.8cqi] leading-tight font-semibold"]}>{item.name}</p>
                <p
                  class={[
                    "pt-[0.6cqi] text-[2.2cqi] leading-snug",
                    item.late ? "text-blue-100" : "text-slate-600",
                  ]}
                >
                  {item.body}
                </p>
              </div>
            {/each}
          </div>
        </div>
      </div>

      <div class={["flex flex-col border-t border-line-hair text-xs md:border-t-0 md:border-s"]}>
        <div class={["flex h-10 items-center gap-2 border-b border-line-hair px-3"]}>
          <Glyph name="search" />
          <span class={["font-semibold"]}>{t("samples.saving")}</span>
        </div>
        <div class={["grid grid-cols-4 gap-px border-b border-line-hair bg-line-hair"]}>
          {#each found as name, index (name)}
            <span
              class={[
                "flex aspect-square items-center justify-center bg-surface-50-950 max-md:nth-[n+9]:hidden",
                index === 0 && "chosen",
              ]}
            >
              <InkIcon {name} size="size-7" />
            </span>
          {/each}
        </div>
        <div class={["flex h-12 items-center gap-3 px-3 max-md:hidden"]}>
          <InkIcon name="savings" size="size-6" />
          <span class={["flex-1 font-semibold"]}>savings</span>
          <span class={["size-4 rounded-sm bg-blue-900"]}></span>
        </div>
        <span
          class={[
            "mt-auto flex h-10 items-center justify-center gap-2 bg-accent font-semibold text-on-tone",
          ]}
        >
          <Glyph name="insert" />{t("insert.label")}
        </span>
      </div>
    </div>
  </div>
</figure>

<style>
  /* 발표 슬라이드 한 장(16:9). 어두운 화면에서도 흰 종이다. */
  .slide {
    container-type: inline-size;
    aspect-ratio: 16 / 9;
    border: 1px solid #e5e5e5;
    background: #fff;
    color: #0f172a;
    display: flex;
    flex-direction: column;
    padding: 5%;
  }
  .chosen {
    background: var(--accent);
    color: var(--on-tone);
  }
  @media (prefers-reduced-motion: no-preference) {
    .chosen {
      animation: choose 0.3s 0.9s ease-out backwards;
    }
    .seat :global(.arrive) {
      animation: arrive 0.5s 1.5s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
    }
    .seat::before {
      content: "";
      position: absolute;
      inset: 0;
      border: 1px dashed #94a3b8;
      border-radius: 12%;
      animation: leave 0.3s 1.6s forwards;
    }
  }
  @keyframes choose {
    from {
      background: light-dark(var(--color-surface-50), var(--color-surface-950));
      color: light-dark(var(--color-surface-950), var(--color-surface-50));
    }
  }
  @keyframes arrive {
    from {
      opacity: 0;
      scale: 0.6;
    }
  }
  @keyframes leave {
    to {
      opacity: 0;
    }
  }
</style>
