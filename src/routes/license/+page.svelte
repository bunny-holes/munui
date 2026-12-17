<!-- 무늬와 무늬가 넣어 주는 아이콘의 라이선스. 소개 페이지 아래 줄에서 온다. -->
<script lang="ts">
  import { resolve } from "$app/paths";
  import { iconSets } from "#lib/entities/icon-set/index.js";

  const link = "text-primary-700-300 underline underline-offset-4";
</script>

<svelte:head>
  <title>무늬 라이선스 · Munui Licenses</title>
</svelte:head>

<main class={["mx-auto flex max-w-2xl flex-col gap-6 p-6"]}>
  <h1 class={["h2"]}>라이선스</h1>

  <section class={["flex flex-col gap-2"]}>
    <h2 class={["h4"]}>무늬</h2>
    <p>
      무늬의 코드는
      <a class={[link]} href="https://opensource.org/license/mit" target="_blank" rel="noreferrer"
        >MIT</a
      >
      또는
      <a
        class={[link]}
        href="https://www.apache.org/licenses/LICENSE-2.0"
        target="_blank"
        rel="noreferrer">Apache-2.0</a
      >
      중 하나를 골라 쓸 수 있습니다.
    </p>
  </section>

  <section class={["flex flex-col gap-2"]}>
    <h2 class={["h4"]}>아이콘과 로고</h2>
    <p>넣은 아이콘은 세트마다 아래 라이선스를 따르며, 발표 자료에 자유롭게 쓸 수 있습니다.</p>
    <ul class={["list-disc pl-5"]}>
      {#each iconSets as set (set.id)}
        <li>
          <a class={[link]} href={set.homepage} target="_blank" rel="noreferrer">{set.title}</a>
          ·
          <a class={[link]} href={set.license.url} target="_blank" rel="noreferrer"
            >{set.license.name}</a
          >
        </li>
      {/each}
    </ul>
    <p>
      로고는 각 회사의 상표입니다. 그림의 라이선스와 별개로, 상표는 그 회사의 사용 지침을 따라 써야
      합니다. 무늬는 그 회사들과 관계가 없습니다.
    </p>
  </section>

  <p><a class={[link]} href={resolve("/")}>무늬 소개로 돌아가기</a></p>
</main>
