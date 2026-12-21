<!-- @component 작업창이 글 대신 쓰는 선 그림. 넣기 단추와 도움말이 같은 모양을 보이게 한곳에 둔다. 뜻은 둘러싼 단추가 말한다. -->
<script lang="ts">
  type Props = {
    /** insert: 슬라이드 틀로 내려오는 화살표, copy: 겹친 사각형, check: 복사한 뒤, close: 닫기(X), history: 되감는 시계(기록), spark: 네 갈래 별(AI로 그리기). */
    name: "insert" | "copy" | "check" | "close" | "history" | "spark";
  };

  let { name }: Props = $props();

  const paths = {
    insert: "M7 5.5H1.5v12h17v-12H13M10 1v11.5M6.5 9l3.5 3.5L13.5 9",
    copy: "M6.5 6.5h11v11h-11zM13.5 6.5v-4h-11v11h4",
    check: "M3.5 10.5l4.5 4.5 8.5-10",
    close: "M4.5 4.5l11 11M15.5 4.5l-11 11",
    history: "M3.5 10a6.5 6.5 0 1 0 1.9-4.6L3 7.8M3 4v3.8h3.8M10 6.5V10l2.5 2",
    spark:
      "M9 2.5c.5 3.6 2.9 6 6.5 6.5-3.6.5-6 2.9-6.5 6.5-.5-3.6-2.9-6-6.5-6.5 3.6-.5 6-2.9 6.5-6.5zM15.5 13v4.5M13.25 15.25h4.5",
  };
</script>

<svg viewBox="0 0 20 20" aria-hidden="true" class={["size-5 shrink-0 fill-none stroke-current"]}>
  <path d={paths[name]} stroke-width="1.5" />
</svg>
