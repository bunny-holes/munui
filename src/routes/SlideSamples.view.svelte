<!-- @component 소개 페이지의 예시 슬라이드 세 장. 무늬에서 찾은 아이콘과 사진으로 만든 발표 자료의 모습이고, 아래에 찾은 말을 적는다. 슬라이드는 종이라 어두운 화면에서도 밝다. 글자와 여백은 슬라이드 너비(cqi)를 따라 함께 커진다. -->
<script lang="ts">
  import { defaultValues, iconSets } from "#lib/entities/icon-set/index.js";
  import { t } from "#lib/shared/i18n/index.js";

  const set = iconSets.find((item) => item.id === "material-symbols")!;
  const icon = (name: string) => set.svgUrl(name, { ...defaultValues(set), weight: 500 });

  const results = $derived([
    { icon: "trending_up", name: t("samples.growth"), body: t("samples.growthBody") },
    { icon: "sentiment_satisfied", name: t("samples.happy"), body: t("samples.happyBody") },
    { icon: "savings", name: t("samples.saving"), body: t("samples.savingBody") },
  ]);
  const site = $derived([
    { icon: "construction", name: t("samples.siteWork"), body: t("samples.siteWorkBody") },
    { icon: "assignment_ind", name: t("samples.siteOwner"), body: t("samples.siteOwnerBody") },
    { icon: "fact_check", name: t("samples.siteReview"), body: t("samples.siteReviewBody") },
  ]);
  const flow = $derived([
    { icon: "search", name: t("samples.research") },
    { icon: "checklist", name: t("samples.plan") },
    { icon: "code", name: t("samples.build") },
    { icon: "rocket_launch", name: t("samples.launch") },
  ]);

  const words = (items: readonly { name: string }[]) => items.map((item) => item.name).join(" · ");
</script>

{#snippet badge(name: string, size: string)}
  <span class={["flex shrink-0 items-center justify-center rounded-full bg-[#1f3a8a]", size]}>
    <img src={icon(name)} alt="" loading="lazy" class={["size-[58%] invert"]} />
  </span>
{/snippet}

{#snippet caption(found: string)}
  <span class={["text-surface-600-400"]}>{t("samples.words")}</span>
  <span class={["font-semibold"]}>{found}</span>
{/snippet}

<div class={["grid gap-px border-t border-line-hair bg-line-hair lg:grid-cols-3"]}>
  <figure class={["flex flex-col bg-surface-50-950 p-4 md:p-6 md:pb-8"]}>
    <div class={["slide"]}>
      <div class={["absolute inset-0 flex flex-col justify-between p-[6cqi]"]}>
        <p class={["text-[6cqi] font-semibold"]}>{t("samples.results")}</p>
        <div class={["grid grid-cols-3 gap-[3cqi]"]}>
          {#each results as item (item.icon)}
            <div class={["flex flex-col items-center gap-[2cqi] text-center"]}>
              {@render badge(item.icon, "size-[15cqi]")}
              <p class={["text-[4.4cqi] leading-tight font-semibold"]}>{item.name}</p>
              <p class={["text-[3.1cqi] leading-snug text-[#475569]"]}>{item.body}</p>
            </div>
          {/each}
        </div>
      </div>
    </div>
    <figcaption class={["flex flex-wrap gap-x-2 pt-3 text-sm"]}>
      {@render caption(words(results))}
    </figcaption>
  </figure>

  <figure class={["flex flex-col bg-surface-50-950 p-4 md:p-6 md:pb-8"]}>
    <div class={["slide"]}>
      <img
        src="/sample-photo.webp"
        alt=""
        width="720"
        height="800"
        loading="lazy"
        class={["absolute inset-y-0 left-0 h-full w-[42%] object-cover"]}
      />
      <div
        class={[
          "absolute inset-y-0 right-0 left-[42%] flex flex-col justify-center gap-[3.2cqi] px-[5cqi]",
        ]}
      >
        <p class={["text-[5.2cqi] leading-tight font-semibold"]}>{t("samples.site")}</p>
        {#each site as item (item.icon)}
          <div class={["flex items-center gap-[2.5cqi]"]}>
            {@render badge(item.icon, "size-[8.5cqi]")}
            <div>
              <p class={["text-[3.6cqi] leading-tight font-semibold"]}>{item.name}</p>
              <p class={["text-[3cqi] leading-snug text-[#475569]"]}>{item.body}</p>
            </div>
          </div>
        {/each}
      </div>
    </div>
    <figcaption class={["flex flex-wrap gap-x-2 pt-3 text-sm"]}>
      {@render caption(words(site))}

      <p class={["w-full pt-1 text-xs text-surface-600-400"]}>
        {t("samples.photoBy")}:
        <a
          class={["underline"]}
          href="https://pixabay.com/photos/meeting-business-architect-office-2284501/"
          target="_blank"
          rel="noreferrer"
        >
          mwitt1337, Pixabay
        </a>
      </p>
    </figcaption>
  </figure>

  <figure class={["flex flex-col bg-surface-50-950 p-4 md:p-6 md:pb-8"]}>
    <div class={["slide"]}>
      <div class={["absolute inset-0 flex flex-col justify-between p-[6cqi]"]}>
        <p class={["text-[6cqi] font-semibold"]}>{t("samples.flow")}</p>
        <ol class={["relative mb-[4cqi] grid grid-cols-4"]}>
          <li
            aria-hidden="true"
            class={["absolute inset-x-[12%] top-[7cqi] h-[0.6cqi] bg-[#cbd5e1]"]}
          ></li>
          {#each flow as item, index (item.icon)}
            <li class={["relative flex flex-col items-center gap-[2cqi] text-center"]}>
              {@render badge(item.icon, "size-[14cqi]")}
              <p class={["text-[3.2cqi] text-[#475569] tabular-nums"]}>{index + 1}</p>
              <p class={["text-[4.2cqi] leading-tight font-semibold"]}>{item.name}</p>
            </li>
          {/each}
        </ol>
      </div>
    </div>
    <figcaption class={["flex flex-wrap gap-x-2 pt-3 text-sm"]}>
      {@render caption(words(flow))}
    </figcaption>
  </figure>
</div>

<style>
  /* 발표 슬라이드 한 장(16:9). 늘 흰 종이다. */
  .slide {
    position: relative;
    container-type: inline-size;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    border: 1px solid light-dark(#e5e5e5, transparent);
    border-radius: 8px;
    background: #fff;
    color: #0f172a;
  }
</style>
