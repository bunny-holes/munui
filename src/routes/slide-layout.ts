// 슬라이드 위의 자리 계산. 단위는 모두 pt다.
export interface Size {
  width: number;
  height: number;
}
export interface Box extends Size {
  left: number;
  top: number;
}

/** 슬라이드 크기를 읽지 못하는 PowerPoint에서 쓰는 16:9의 크기. */
export const wideSlide: Size = { width: 960, height: 540 };

/** 비율을 지키며 `box` 안 가운데에 꼭 맞춘다. */
export function fitInside(size: Size, box: Box): Box {
  const ratio = Math.min(box.width / size.width, box.height / size.height);
  return centered({ width: size.width * ratio, height: size.height * ratio }, box);
}

/** 긴 변을 `long`으로 맞춰 `box`의 가운데에 둔다. 배경이 생기거나 없어져도 아이콘이 제자리에 남는다. */
export function aroundCenter(size: Size, long: number, box: Box): Box {
  const ratio = long / Math.max(size.width, size.height);
  return centered({ width: size.width * ratio, height: size.height * ratio }, box);
}

function centered(size: Size, box: Box): Box {
  return {
    ...size,
    left: box.left + (box.width - size.width) / 2,
    top: box.top + (box.height - size.height) / 2,
  };
}

/**
 * 여러 개를 슬라이드 가운데에 간격을 맞춰 늘어놓는다. 폭의 80%를 넘으면 다음 줄로 내린다. 같은 줄은 가운데를 맞춘다.
 */
export function arrange(sizes: readonly Size[], slide: Size): Box[] {
  const gap = Math.max(...sizes.map((size) => Math.max(size.width, size.height))) / 2;
  const rows: Size[][] = [];
  let used = Infinity;
  for (const size of sizes) {
    if (used + gap + size.width > slide.width * 0.8) {
      rows.push([]);
      used = -gap;
    }
    rows[rows.length - 1].push(size);
    used += gap + size.width;
  }
  const tall = rows.map((row) => Math.max(...row.map((size) => size.height)));
  let top = (slide.height - tall.reduce((sum, height) => sum + height + gap, -gap)) / 2;
  return rows.flatMap((row, at) => {
    let left = (slide.width - row.reduce((sum, size) => sum + size.width + gap, -gap)) / 2;
    const placed = row.map((size) => {
      const box = { ...size, left, top: top + (tall[at] - size.height) / 2 };
      left += size.width + gap;
      return box;
    });
    top += tall[at] + gap;
    return placed;
  });
}
