<!-- @component 검색과 공유에 쓰는 머리 정보: 제목, 설명, 대표 주소, 공유 그림. 소개·지원 같은 공개 페이지에 둔다. -->
<script lang="ts">
  type Props = {
    title: string;
    description?: string;
    /** 이 페이지의 경로. 예: `/support` */
    path: string;
  };
  let { title, description, path }: Props = $props();

  const site = "https://munui.xiyo.dev";
</script>

<svelte:head>
  <title>{title}</title>
  <link rel="canonical" href={site + path} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="무늬" />
  <meta property="og:title" content={title} />
  <meta property="og:url" content={site + path} />
  <meta property="og:image" content={`${site}/og.png`} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  {#if description}
    <meta name="description" content={description} />
    <meta property="og:description" content={description} />
  {/if}
</svelte:head>
