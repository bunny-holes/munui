<!-- 무늬와 무늬가 넣어 주는 아이콘의 라이선스. 소개 페이지 아래 줄에서 온다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { iconSets } from "#lib/entities/icon-set/index.js";
  import { splitAt, t, tOr, tSplit } from "#lib/shared/i18n/index.js";
  import DocumentPage from "../DocumentPage.view.svelte";
  import PageHead from "../PageHead.view.svelte";

  const link = "text-primary-700-300 underline underline-offset-4";
  /** 코드 라이선스 문장을 두 링크 자리({mit}, {apache}) 앞뒤로 나눈다. */
  const code = $derived.by(() => {
    const [before, rest] = tSplit("license.code", "mit");
    return [before, ...splitAt(rest, "apache")];
  });
</script>

<PageHead title={t("license.title")} path="/license" />

<DocumentPage title={t("footer.license")}>
  <section class={["flex flex-col gap-2"]}>
    <h2 class={["text-xl font-semibold"]}>{t("brand")}</h2>
    <p>
      {code[0]}<a
        class={[link]}
        href="https://opensource.org/license/mit"
        target="_blank"
        rel="noreferrer"
      >
        MIT
      </a>{code[1]}<a
        class={[link]}
        href="https://www.apache.org/licenses/LICENSE-2.0"
        target="_blank"
        rel="noreferrer"
      >
        Apache-2.0
      </a>{code[2]}
    </p>
  </section>

  <section class={["flex flex-col gap-2"]}>
    <h2 class={["text-xl font-semibold"]}>{t("license.icons")}</h2>
    <p>{t("license.iconsBody")}</p>
    <ul class={["list-disc pl-5"]}>
      {#each iconSets as set (set.id)}
        <li>
          <a class={[link]} href={set.homepage} target="_blank" rel="noreferrer">
            {tOr(`setTitle.${set.id}`, set.title)}
          </a>
          ·
          <a class={[link]} href={set.license.url} target="_blank" rel="noreferrer">
            {set.license.name}
          </a>
        </li>
      {/each}
    </ul>
    <p>{t("license.logos")}</p>
  </section>

  <p>{t("license.font")}</p>

  <p><a class={[link]} href={resolve("/")}>{t("license.back")}</a></p>
</DocumentPage>
