<!-- @component 작업창이 글 대신 쓰는 선 그림(20×20, 선 1.5). 이름표와 단추가 같은 모양을 보이게 한곳에 둔다. 뜻은 둘러싼 단추나 툴팁이 말한다. 면이 필요한 그림(채운 별, 면 디자인)은 선 위에 면을 더 칠한다. -->
<script lang="ts" module>
  /** 선과, 있으면 그 위에 칠하는 면. */
  const glyphs = {
    /** 슬라이드 틀로 내려오는 화살표. */
    insert: { line: "M7 5.5H1.5v12h17v-12H13M10 1v11.5M6.5 9l3.5 3.5L13.5 9" },
    /** 겹친 사각형. */
    copy: { line: "M6.5 6.5h11v11h-11zM13.5 6.5v-4h-11v11h4" },
    check: { line: "M3.5 10.5l4.5 4.5 8.5-10" },
    close: { line: "M4.5 4.5l11 11M15.5 4.5l-11 11" },
    /** 되감는 시계(기록). */
    history: { line: "M3.5 10a6.5 6.5 0 1 0 1.9-4.6L3 7.8M3 4v3.8h3.8M10 6.5V10l2.5 2" },
    /** 돋보기(찾기). */
    search: { line: "M3 8.5a5.5 5.5 0 1 0 11 0 5.5 5.5 0 1 0-11 0zM12.5 12.5l5 5" },
    /** 동그라미 속 물음표(도움말). */
    help: {
      line: "M2.5 10a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0zM7.75 8a2.25 2.25 0 1 1 3.3 2c-.65.35-1.05.8-1.05 1.5v.5M10 13.5v1.25",
    },
    /** 다섯 갈래 별(즐겨찾기). */
    star: { line: "M10 2.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.3l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" },
    starred: {
      line: "M10 2.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.3l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z",
      fill: "M10 2.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2L10 14.3l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z",
    },
    /** 아래 갈매기(펼치기). */
    chevron: { line: "M5.5 8l4.5 4.5L14.5 8" },
    /** 스포이드(화면에서 색 따기). */
    eyedropper: {
      line: "M2.5 17.5l1-1h2.5l7.5-7.5M3.5 16.5V14l7.5-7.5M12.5 5l2.8-2.8a1.75 1.75 0 0 1 2.5 2.5L15 7.5l.35.35a1.75 1.75 0 0 1-2.5 2.5L9.65 7.15a1.75 1.75 0 0 1 2.5-2.5z",
    },
    /** 손잡이가 달린 세 줄(설정 펼치기). */
    sliders: {
      line: "M3 5.5h8M14 5.5h3M3 10h3M9 10h8M3 14.5h9M15 14.5h2M12.5 4v3M7.5 8.5v3M13.5 13v3",
    },
    /** 작은 네모에서 바깥 귀로 뻗는 화살표(넣는 크기). */
    size: { line: "M2.5 10.5h7v7h-7zM12 2.5h5.5V8M17.5 2.5 11 9" },
    /** 굵어지는 세 줄(굵기). */
    weight: { line: "M3 4.25h14M3 8.25h14v1.5H3zM3 12.75h14v3.5H3z" },
    /** 화살표 끝(누르기). 두 번 누르기와 여러 개 고르기에 쓴다. */
    pointer: { line: "M5 2.75 15 9l-4.6 1.4L13 16l-1.9.9-2.5-5.6L5 14.5z" },
    /** 네 칸(전체). */
    grid: { line: "M3 3h5.5v5.5H3zM11.5 3H17v5.5h-5.5zM3 11.5h5.5V17H3zM11.5 11.5H17V17h-5.5z" },
    /** 동그라미, 네모, 세모(아이콘 탭). */
    shapes: {
      line: "M2.5 6a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0zM11.5 11.5h6v6h-6zM2.5 17.5l3.5-6 3.5 6z",
    },
    /** 해와 산이 든 틀(사진). */
    photo: {
      line: "M2.5 3.5h15v13h-15zM2.5 14l4.5-4.5 4 4 2.5-2.5 4 4M12 7a1.25 1.25 0 1 0 2.5 0 1.25 1.25 0 1 0-2.5 0z",
    },
    /** 연필(그린 그림). */
    drawing: { line: "M3 17l1-4.5L13.5 3 17 6.5 7.5 16zM11 5.5 14.5 9" },
    /** 빗금 친 판(텍스처). */
    texture: { line: "M2.5 2.5h15v15h-15zM2.5 10 10 2.5M2.5 17.5l15-15M10 17.5l7.5-7.5" },
    /** 가로로 긴 틀과 세로로 긴 틀(사진의 방향). */
    landscape: { line: "M2.5 5.5h15v9h-15z" },
    portrait: { line: "M5.5 2.5h9v15h-9z" },
    /** 디자인 거르기: 선, 면, 두 톤, 컬러, 로고. */
    "look-line": { line: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0z" },
    "look-fill": {
      line: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0z",
      fill: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0z",
    },
    "look-duotone": { line: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0z", fill: "M10 3a7 7 0 0 0 0 14z" },
    "look-color": { line: "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0zM10 10V3M10 10l6 3.5M10 10l-6 3.5" },
    /** 꼬리표(로고·상표). */
    "look-brand": { line: "M2.75 2.75h7l7.5 7.5-7 7-7.5-7.5zM6.5 5.75v1.5" },
  } satisfies Record<string, { line: string; fill?: string }>;

  export type GlyphName = keyof typeof glyphs;
</script>

<script lang="ts">
  type Props = {
    name: GlyphName;
    /** 그림 크기 class. 기본은 size-5(20px). */
    size?: string;
  };

  let { name, size = "size-5" }: Props = $props();

  const glyph = $derived<{ line: string; fill?: string }>(glyphs[name]);
</script>

<svg viewBox="0 0 20 20" aria-hidden="true" class={[size, "shrink-0 fill-none stroke-current"]}>
  {#if glyph.fill}
    <path d={glyph.fill} class={["fill-current"]} stroke="none" />
  {/if}
  <path d={glyph.line} stroke-width="1.5" />
</svg>
