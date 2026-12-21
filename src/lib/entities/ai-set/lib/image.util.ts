// 그림 모델이 그린 PNG를 작업창에서 다듬는다: 단색은 SVG 패스로 따고, 컬러는 흰 바탕을 지운다. 픽셀만 다루는 순수
// 함수라 시험에서 바로 돈다. PNG를 픽셀로 풀고 다시 묶는 일은 picture.ts(브라우저)가 한다.
//
// Worker에서 하지 않는 까닭: Workers 무료 플랜은 요청마다 CPU 10ms까지인데, 512px 그림 하나를 풀어 따는 데만
// 10~35ms가 든다(2026-12-21 시험). 그래서 브라우저가 다듬어 올리고, Worker는 올라온 SVG를 cleanGlyphSvg로 다시 쓴다.
import { cleanGlyphSvg } from "./ai-set.util.js";

/** ImageData와 같은 모양. RGBA 8비트가 줄마다 이어진다. */
export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** 정사각형 자리. 그림 밖으로 나갈 수 있다(그 자리는 비어 있다). */
export interface SquareBox {
  x: number;
  y: number;
  size: number;
}

/** 어두운 칸: 밝기가 반 아래이고 보이는 칸. */
function dark(data: Uint8ClampedArray, at: number): boolean {
  return data[at + 3] > 127 && data[at] * 0.299 + data[at + 1] * 0.587 + data[at + 2] * 0.114 < 128;
}

/** 단색 그림을 검정과 흰색 두 색으로 나눈다. 따기 전에 회색 테두리를 없앤다. */
export function binarize(pixels: Pixels): Pixels {
  const data = new Uint8ClampedArray(pixels.data.length);
  for (let at = 0; at < data.length; at += 4) {
    const value = dark(pixels.data, at) ? 0 : 255;
    data[at] = value;
    data[at + 1] = value;
    data[at + 2] = value;
    data[at + 3] = 255;
  }
  return { data, width: pixels.width, height: pixels.height };
}

/**
 * 그림이 있는 칸(`ink`)을 둘러싼 정사각형에 한 변의 `pad`만큼 여백을 둔다. 그림 모델은 아이콘을 가운데 반쯤에만
 * 그려, 그대로 넣으면 슬라이드에서 작게 보인다. 그림이 없으면 전체다.
 */
export function inkBox(
  pixels: Pixels,
  ink: (data: Uint8ClampedArray, at: number) => boolean,
  pad = 0.08,
): SquareBox {
  const { data, width, height } = pixels;
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!ink(data, (y * width + x) * 4)) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return { x: 0, y: 0, size: Math.max(width, height) };
  const inner = Math.max(right - left + 1, bottom - top + 1);
  const size = Math.ceil(inner / (1 - 2 * pad));
  return {
    x: Math.floor((left + right + 1) / 2 - size / 2),
    y: Math.floor((top + bottom + 1) / 2 - size / 2),
    size,
  };
}

/** 정사각형 자리를 오려 낸다. 그림 밖은 투명하다. */
export function cropSquare(pixels: Pixels, box: SquareBox): Pixels {
  const data = new Uint8ClampedArray(box.size * box.size * 4);
  for (let y = 0; y < box.size; y++) {
    const sourceY = box.y + y;
    if (sourceY < 0 || sourceY >= pixels.height) continue;
    for (let x = 0; x < box.size; x++) {
      const sourceX = box.x + x;
      if (sourceX < 0 || sourceX >= pixels.width) continue;
      const from = (sourceY * pixels.width + sourceX) * 4;
      data.set(pixels.data.subarray(from, from + 4), (y * box.size + x) * 4);
    }
  }
  return { data, width: box.size, height: box.size };
}

/** 가장자리 칸의 색(채널마다 가운데 값). 그림 모델이 "흰 바탕"이라 해도 조금 회색이나 누런 빛이 돈다. */
function edgeColor(pixels: Pixels): [number, number, number] {
  const { data, width, height } = pixels;
  const channels: number[][] = [[], [], []];
  const add = (x: number, y: number) => {
    const at = (y * width + x) * 4;
    for (let channel = 0; channel < 3; channel++) channels[channel].push(data[at + channel]);
  };
  for (let x = 0; x < width; x++) {
    add(x, 0);
    add(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    add(0, y);
    add(width - 1, y);
  }
  const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
  return [middle(channels[0]), middle(channels[1]), middle(channels[2])];
}

/**
 * 컬러 그림의 바탕을 투명하게 한다. 가장자리의 색을 바탕색으로 보고, 가장자리에서 시작해 바탕색과 거의 같은 칸만
 * 지운다(flood fill). 그래서 그림 안의 흰 곳과 연한 면은 남는다. `tolerance`는 채널마다 바탕색과 벌어져도 되는 값이다
 * (그림 모델의 흰 바탕은 가장자리에서 많아야 7쯤 흔들린다, 2026-12-21 시험).
 *
 * 지운 곳에서 두 칸 안쪽은 바탕과 그림 테두리가 섞인 색이다(안티에일리어싱). 그대로 두면 어두운 슬라이드에서 흰 테가
 * 뜬다. 그래서 둘레(5×5) 칸 가운데 바탕과 가장 먼 색을 그림 색으로 보고, 바탕과 벌어진 만큼만 보이게 하고(알파)
 * 섞인 바탕을 빼 색을 되돌린다.
 */
export function clearBackground(pixels: Pixels, tolerance = 10): Pixels {
  const { width, height } = pixels;
  const source = pixels.data;
  const data = new Uint8ClampedArray(source);
  const background = edgeColor(pixels);
  const distance = (index: number) => {
    const at = index * 4;
    return Math.max(
      Math.abs(source[at] - background[0]),
      Math.abs(source[at + 1] - background[1]),
      Math.abs(source[at + 2] - background[2]),
    );
  };
  const cleared = new Uint8Array(width * height);
  const stack: number[] = [];
  const visit = (index: number) => {
    if (cleared[index] || distance(index) > tolerance) return;
    cleared[index] = 1;
    stack.push(index);
  };
  for (let x = 0; x < width; x++) {
    visit(x);
    visit((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  while (stack.length > 0) {
    const index = stack.pop()!;
    const x = index % width;
    if (x > 0) visit(index - 1);
    if (x < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < width * (height - 1)) visit(index + width);
  }
  /** 섞인 색으로 보는 두께(칸). */
  const reach = 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const at = index * 4;
      if (cleared[index]) {
        data[at + 3] = 0;
        continue;
      }
      let near = false;
      let far = 0;
      for (let dy = -reach; dy <= reach; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= height) continue;
        for (let dx = -reach; dx <= reach; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= width) continue;
          const other = ny * width + nx;
          if (cleared[other]) near = true;
          else far = Math.max(far, distance(other));
        }
      }
      if (!near) continue;
      const own = distance(index);
      const share =
        far > tolerance ? Math.min(1, Math.max(0, (own - tolerance) / (far - tolerance))) : 0;
      data[at + 3] = Math.round(source[at + 3] * share);
      if (share <= 0) continue;
      for (let channel = 0; channel < 3; channel++)
        data[at + channel] =
          background[channel] + (source[at + channel] - background[channel]) / share;
    }
  }
  return { data, width, height };
}

const black = { r: 0, g: 0, b: 0, a: 255 };
const white = { r: 255, g: 255, b: 255, a: 255 };

/**
 * 단색 그림을 SVG로 딴다(imagetracerjs, Unlicense). 검정 패스만 남기고 viewBox를 그림 둘레의 정사각형으로 좁힌다.
 * 결과는 cleanGlyphSvg를 거친 모양이라 Worker가 그대로 받는다. 딸 것이 없으면 null.
 */
export async function traceGlyph(pixels: Pixels): Promise<string | null> {
  const { default: tracer } = await import("imagetracerjs");
  const bw = binarize(pixels);
  const svg = tracer.imagedataToSVG(bw, {
    ltres: 1,
    qtres: 1,
    pathomit: 16,
    colorsampling: 0,
    numberofcolors: 2,
    pal: [black, white],
    blurradius: 0,
    roundcoords: 1,
    strokewidth: 0,
    linefilter: true,
    viewbox: true,
    desc: false,
  });
  const paths = [...svg.matchAll(/<path\b[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => /\sfill="rgb\(0,0,0\)"/.test(tag))
    .map((tag) => /\sd="([^"]*)"/.exec(tag)?.[1] ?? "")
    .filter(Boolean);
  if (paths.length === 0) return null;
  const box = inkBox(bw, dark);
  return cleanGlyphSvg(
    `<svg viewBox="${box.x} ${box.y} ${box.size} ${box.size}">${paths.map((d) => `<path d="${d}"/>`).join("")}</svg>`,
  );
}

/** 컬러 그림을 다듬는다: 흰 바탕을 지우고 그림 둘레의 정사각형으로 오린다. */
export function trimColor(pixels: Pixels): Pixels {
  const clear = clearBackground(pixels);
  return cropSquare(
    clear,
    inkBox(clear, (data, at) => data[at + 3] > 24),
  );
}
