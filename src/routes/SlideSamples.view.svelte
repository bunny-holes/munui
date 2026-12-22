<!--
  @component 소개 페이지의 예시 슬라이드 다섯 장: 사진 표지, 고객 여정, 자동 출고, 에너지 로드맵, 매장 콘셉트. 무늬에서 찾은 아이콘과 사진으로
  만들고, PowerPoint에서 그대로 만들 수 있는 것(도형, 선, 그러데이션, 투명한 면)만 쓴다. 자리와 글자는 모두 슬라이드 너비(cqi)를 따라 함께
  커진다. 어두운 화면에서도 슬라이드의 색은 그대로다. 아래에는 찾은 말과 세트, 사진 작가를 적는다.
-->
<script lang="ts">
  import { t } from "#lib/shared/i18n/index.js";
  import InkIcon from "./InkIcon.view.svelte";

  const uid = $props.id();

  const cover = $derived([
    { icon: "location_city", name: t("deck.place") },
    { icon: "group", name: t("deck.people") },
    { icon: "park", name: t("deck.green") },
    { icon: "trending_up", name: t("deck.profit") },
  ]);
  /** 여정의 점. x와 y는 슬라이드 너비의 백분율이고, 아래 곡선이 이 점들을 지난다. */
  const journey = $derived([
    { icon: "magnifying-glass", x: 12, y: 30, name: t("deck.find"), body: t("deck.findBody") },
    { icon: "star", x: 31, y: 27, name: t("deck.compare"), body: t("deck.compareBody") },
    { icon: "shopping-bag", x: 50, y: 20, name: t("deck.buy"), body: t("deck.buyBody") },
    { icon: "package", x: 69, y: 34, name: t("deck.wait"), body: t("deck.waitBody"), low: true },
    { icon: "heart", x: 88, y: 17, name: t("deck.again"), body: t("deck.againBody") },
  ]);
  /** 점과 점을 양 끝이 수평인 곡선으로 잇는다. */
  const curve = $derived(
    journey
      .map(({ x, y }, index) => {
        if (index === 0) return `M${x} ${y}`;
        const before = journey[index - 1];
        const middle = (before.x + x) / 2;
        return `C${middle} ${before.y} ${middle} ${y} ${x} ${y}`;
      })
      .join(" "),
  );
  const flow = $derived([
    { icon: "smartphone", at: "0:00", name: t("deck.order") },
    { icon: "credit-card", at: "0:20", name: t("deck.pay") },
    { icon: "scan-barcode", at: "1:40", name: t("deck.pick") },
    { icon: "truck", at: "3:00", name: t("deck.ship"), last: true },
  ]);
  const flowFacts = $derived([
    { value: "99.9%", name: t("deck.accuracy") },
    { value: "24h", name: t("deck.nonstop") },
    { value: "−38%", name: t("deck.shipCost") },
  ]);
  const energy = $derived([
    { icon: "wind_power", year: "2026", value: 18, name: t("deck.energy1") },
    { icon: "battery_charging_full", year: "2028", value: 34, name: t("deck.energy2") },
    { icon: "bolt", year: "2030", value: 50, name: t("deck.energy3") },
  ]);
  const cafe = $derived([
    { icon: "coffee", name: t("deck.coffee"), body: t("deck.coffeeBody") },
    { icon: "chair", name: t("deck.chair"), body: t("deck.chairBody") },
    { icon: "menu_book", name: t("deck.book"), body: t("deck.bookBody") },
    { icon: "music_note", name: t("deck.music"), body: t("deck.musicBody") },
  ]);

  /** Phosphor(MIT)와 Lucide(ISC)의 그림. 받아 둔 파일을 쓴다. */
  const picture = (name: string) => `/samples/icons/${name}.svg`;

  type Shot = { name: string; author: string; page: string };
  const photos = {
    cover: {
      name: "Rufat Mammadov",
      author: "https://unsplash.com/@rufatmammadov",
      page: "https://unsplash.com/photos/grayscale-photo-of-man-walking-on-road-ak5R4Y7MkW8",
    },
    energy: {
      name: "Vista Wei",
      author: "https://unsplash.com/@weista",
      page: "https://unsplash.com/photos/windmill-on-mountain-0eDlr5DvZLY",
    },
    cafe: {
      name: "99.films",
      author: "https://unsplash.com/@99films",
      page: "https://unsplash.com/photos/round-brown-wooden-tables-beside-black-leather-sofa-yr9l_xQPDL0",
    },
  } satisfies Record<string, Shot>;
  /** Unsplash가 바라는 출처 표시. */
  const from = "?utm_source=munui&utm_medium=referral";
</script>

{#snippet caption(words: string, set: string, photo?: Shot)}
  <span class={["flex flex-wrap gap-x-4 gap-y-1"]}>
    <span>
      <span class={["text-surface-600-400"]}>{t("samples.words")}</span>
      <span class={["font-medium"]}>{words}</span>
    </span>
    <span class={["text-surface-600-400"]}>{set}</span>
    {#if photo}
      <span class={["text-surface-600-400"]}>
        {t("samples.photoBy")}
        <a class={["underline"]} href={photo.author + from} target="_blank" rel="noreferrer">
          {photo.name}
        </a>,
        <a class={["underline"]} href={photo.page + from} target="_blank" rel="noreferrer">
          Unsplash
        </a>
      </span>
    {/if}
  </span>
{/snippet}

<div class={["border-t border-line-hair"]}>
  <figure class={["p-4 pb-6 md:p-10"]}>
    <div class={["slide bg-neutral-950 text-white"]}>
      <img
        src="/samples/cover.webp"
        alt=""
        width="1800"
        height="1202"
        loading="lazy"
        class={["absolute inset-x-0 top-0 h-[45cqi] w-full object-cover object-bottom"]}
      />
      <div
        class={["absolute inset-x-0 top-0 h-[45cqi] bg-linear-to-br from-black/75 via-black/15"]}
      ></div>
      <div class={["absolute top-[5cqi] left-[5cqi] w-[56cqi]"]}>
        <p class={["text-[1.6cqi] font-medium text-white/80"]}>{t("deck.coverTag")}</p>
        <p
          class={[
            "pt-[2cqi] text-[5.4cqi] leading-[1.18] font-semibold tracking-tight text-balance",
          ]}
        >
          {t("deck.coverTitle")}
        </p>
      </div>
      <div class={["absolute inset-x-0 bottom-0 grid h-[11.25cqi] grid-cols-4 bg-neutral-950"]}>
        {#each cover as item, index (item.icon)}
          <div
            class={[
              "flex items-center gap-[1.6cqi] border-white/15 ps-[3cqi] not-first:border-s first:ps-[5cqi]",
            ]}
          >
            <InkIcon name={item.icon} size="size-[3.6cqi]" weight={200} />
            <div>
              <p class={["text-[1.3cqi] text-white/60 tabular-nums"]}>0{index + 1}</p>
              <p class={["text-[1.9cqi] leading-tight font-medium"]}>{item.name}</p>
            </div>
          </div>
        {/each}
      </div>
    </div>
    <figcaption class={["pt-4 text-sm"]}>
      {@render caption(t("deck.coverWords"), "Material Symbols", photos.cover)}
    </figcaption>
  </figure>
</div>

<div class={["grid gap-px border-t border-line-hair bg-line-hair lg:grid-cols-2"]}>
  <figure class={["bg-surface-50-950 p-4 pb-6 md:p-10"]}>
    <div class={["slide bg-white text-slate-900"]}>
      <div class={["absolute top-[4.5cqi] left-[5cqi]"]}>
        <p class={["text-slide-note font-semibold text-indigo-600"]}>{t("deck.journeyTag")}</p>
        <p class={["pt-[0.8cqi] text-slide-title leading-tight font-semibold tracking-tight"]}>
          {t("deck.journeyTitle")}
        </p>
      </div>
      <svg viewBox="0 0 100 56.25" aria-hidden="true" class={["absolute inset-0 size-full"]}>
        <defs>
          <linearGradient id="{uid}-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#6366f1" stop-opacity="0.22" />
            <stop offset="1" stop-color="#6366f1" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d="{curve} V41 H12 Z" fill="url(#{uid}-fill)" />
        {#each journey as point (point.icon)}
          <path
            d="M{point.x} {point.y} V41"
            stroke={point.low ? "#e5484d" : "#c7c9e0"}
            stroke-width="0.15"
            stroke-dasharray="0.6 0.6"
          />
        {/each}
        <path d={curve} fill="none" stroke="#4f46e5" stroke-width="0.5" stroke-linecap="round" />
      </svg>
      {#each journey as point (point.icon)}
        <span
          class={[
            "absolute flex size-[6.4cqi] -translate-1/2 items-center justify-center rounded-full border-[0.35cqi]",
            point.low
              ? "border-red-600 bg-red-600 text-white"
              : "border-indigo-600 bg-white text-indigo-600",
          ]}
          style:left="{point.x}cqi"
          style:top="{point.y}cqi"
        >
          <InkIcon src={picture(point.icon)} size="size-[3.6cqi]" />
        </span>
        <div
          class={["absolute top-[42.5cqi] w-[17.5cqi] -translate-x-1/2 text-center"]}
          style:left="{point.x}cqi"
        >
          <p class={["text-slide-name font-semibold", point.low && "text-red-700"]}>{point.name}</p>
          <p class={["pt-[0.5cqi] text-slide-note leading-snug text-balance text-slate-600"]}>
            {point.body}
          </p>
        </div>
      {/each}
      <p
        class={[
          "absolute top-[32.4cqi] left-[73.6cqi] rounded-full bg-red-50 px-[1.5cqi] py-[0.7cqi] text-slide-note font-semibold whitespace-nowrap text-red-700",
        ]}
      >
        {t("deck.journeyFix")}
      </p>
    </div>
    <figcaption class={["pt-4 text-sm"]}>
      {@render caption(t("deck.journeyWords"), "Phosphor")}
    </figcaption>
  </figure>

  <figure class={["bg-surface-50-950 p-4 pb-6 md:p-10"]}>
    <div class={["slide night bg-slate-950 text-white"]}>
      <div class={["absolute top-[4.5cqi] left-[5cqi]"]}>
        <p class={["text-slide-note font-semibold text-blue-300"]}>{t("deck.flowTag")}</p>
        <p class={["pt-[0.8cqi] text-slide-title leading-tight font-semibold tracking-tight"]}>
          {t("deck.flowTitle")}
        </p>
      </div>
      <span
        class={[
          "absolute top-[24.4cqi] left-[14cqi] h-[0.3cqi] w-[72cqi] bg-linear-to-r from-slate-700 to-blue-400",
        ]}
      ></span>
      <ol class={["absolute inset-x-[2cqi] top-[19cqi] grid grid-cols-4"]}>
        {#each flow as item (item.icon)}
          <li class={["flex flex-col items-center"]}>
            <span
              class={[
                "flex size-[11cqi] items-center justify-center rounded-[2.4cqi] border-[0.2cqi]",
                item.last
                  ? "border-blue-300 bg-blue-600 shadow-[0_0_6cqi] shadow-blue-600"
                  : "border-slate-700 bg-slate-900 text-blue-100",
              ]}
            >
              <InkIcon src={picture(item.icon)} size="size-[5cqi]" />
            </span>
            <p class={["pt-[1.4cqi] text-[2.8cqi] leading-none font-semibold tabular-nums"]}>
              {item.at}
            </p>
            <p class={["pt-[0.8cqi] text-slide-note text-slate-300"]}>{item.name}</p>
          </li>
        {/each}
      </ol>
      <dl
        class={["absolute inset-x-[5cqi] bottom-[4cqi] grid grid-cols-3 border-t border-white/15"]}
      >
        {#each flowFacts as fact (fact.value)}
          <div class={["flex items-baseline gap-[1.2cqi] pt-[2cqi]"]}>
            <dd class={["text-[3.2cqi] leading-none font-semibold tracking-tight tabular-nums"]}>
              {fact.value}
            </dd>
            <dt class={["text-slide-note text-slate-300"]}>{fact.name}</dt>
          </div>
        {/each}
      </dl>
    </div>
    <figcaption class={["pt-4 text-sm"]}>
      {@render caption(t("deck.flowWords"), "Lucide")}
    </figcaption>
  </figure>

  <figure class={["bg-surface-50-950 p-4 pb-6 md:p-10"]}>
    <div class={["slide bg-orange-100 text-cyan-950"]}>
      <img
        src="/samples/energy.webp"
        alt=""
        width="1200"
        height="675"
        loading="lazy"
        class={["absolute inset-0 size-full object-cover"]}
      />
      <div class={["absolute top-[4.5cqi] left-[5cqi]"]}>
        <p class={["text-slide-note font-semibold"]}>{t("deck.energyTag")}</p>
        <p class={["pt-[0.8cqi] text-slide-title leading-tight font-semibold tracking-tight"]}>
          {t("deck.energyTitle")}
        </p>
      </div>
      <ol
        class={["absolute inset-x-0 bottom-0 grid h-[21cqi] grid-cols-3 bg-cyan-950/90 text-white"]}
      >
        {#each energy as item (item.year)}
          <li
            class={[
              "relative flex flex-col justify-center border-white/15 ps-[4cqi] not-first:border-s first:ps-[5cqi]",
            ]}
          >
            <p
              class={["flex items-center gap-[1cqi] text-slide-note text-orange-200 tabular-nums"]}
            >
              <InkIcon name={item.icon} size="size-[3cqi]" weight={300} />{item.year}
            </p>
            <p
              class={[
                "pt-[1cqi] text-slide-figure leading-none font-semibold tracking-tight tabular-nums",
              ]}
            >
              {item.value}<span class={["text-[3cqi]"]}>%</span>
            </p>
            <p class={["pt-[1cqi] text-slide-note text-white/80"]}>{item.name}</p>
            <span
              class={["absolute top-0 left-0 h-[0.5cqi] bg-orange-300"]}
              style:width="{item.value * 2}%"
            ></span>
          </li>
        {/each}
      </ol>
    </div>
    <figcaption class={["pt-4 text-sm"]}>
      {@render caption(t("deck.energyWords"), "Material Symbols", photos.energy)}
    </figcaption>
  </figure>

  <figure class={["bg-surface-50-950 p-4 pb-6 md:p-10"]}>
    <div class={["slide bg-stone-100 text-stone-900"]}>
      <img
        src="/samples/cafe.webp"
        alt=""
        width="1000"
        height="670"
        loading="lazy"
        class={["absolute inset-y-0 right-0 h-full w-[42cqi] object-cover"]}
      />
      <div class={["absolute inset-y-0 left-0 flex w-[58cqi] flex-col p-[5cqi]"]}>
        <p class={["text-slide-note font-semibold text-orange-800"]}>{t("deck.cafeTag")}</p>
        <p class={["pt-[0.8cqi] text-slide-title leading-tight font-semibold tracking-tight"]}>
          {t("deck.cafeTitle")}
        </p>
        <ul class={["mt-auto grid grid-cols-2 gap-x-[3cqi] gap-y-[3cqi]"]}>
          {#each cafe as item (item.icon)}
            <li class={["flex gap-[1.6cqi]"]}>
              <InkIcon name={item.icon} size="size-[4.4cqi] text-orange-800" weight={300} />
              <div>
                <p class={["text-slide-name leading-tight font-semibold"]}>{item.name}</p>
                <p class={["pt-[0.4cqi] text-slide-note leading-snug text-stone-600"]}>
                  {item.body}
                </p>
              </div>
            </li>
          {/each}
        </ul>
        <div
          class={[
            "mt-[3.6cqi] flex items-baseline gap-[2cqi] border-t border-stone-300 pt-[2.4cqi]",
          ]}
        >
          <span class={["text-slide-note text-stone-600"]}>{t("deck.stay")}</span>
          <span class={["text-[2.6cqi] text-stone-600 tabular-nums"]}>48</span>
          <span class={["text-[2.2cqi] text-orange-800"]}>→</span>
          <span class={["text-[4.6cqi] leading-none font-semibold tabular-nums"]}>
            75<span class={["text-[2.2cqi]"]}>{t("deck.minutes")}</span>
          </span>
        </div>
      </div>
    </div>
    <figcaption class={["pt-4 text-sm"]}>
      {@render caption(t("deck.cafeWords"), "Material Symbols", photos.cafe)}
    </figcaption>
  </figure>
</div>

<style>
  /* 발표 슬라이드 한 장(16:9). */
  .slide {
    position: relative;
    container-type: inline-size;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border-radius: 8px;
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 0.08),
      0 16px 32px -20px rgb(0 0 0 / 0.35);
  }
  /* 위 가운데에서 번지는 푸른 빛. */
  .night {
    background-image: radial-gradient(ellipse 70% 60% at 80% 45%, #1b2f6b, transparent);
  }
</style>
