import type { BackgroundShape, IconLook } from "../model/types.js";

const hexColor = /^#[0-9a-f]{6}$/i;

/** `#rrggbb`만 받는다. 다른 값은 SVG에 들어가지 않게 기본값으로 바꾼다. */
export function safeColor(value: string, fallback: string): string {
  return hexColor.test(value) ? value.toLowerCase() : fallback;
}

interface ViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

function parseViewBox(svg: string): ViewBox {
  const match = /viewBox="([^"]+)"/.exec(svg);
  const numbers =
    match?.[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number) ?? [];
  if (numbers.length === 4 && numbers.every(Number.isFinite) && numbers[2] > 0 && numbers[3] > 0) {
    const [x, y, width, height] = numbers;
    return { x, y, width, height };
  }
  const width = Number(/\swidth="([\d.]+)"/.exec(svg)?.[1] ?? 24);
  const height = Number(/\sheight="([\d.]+)"/.exec(svg)?.[1] ?? 24);
  return { x: 0, y: 0, width, height };
}

function innerMarkup(svg: string): string {
  const match = /<svg\b[^>]*>([\s\S]*)<\/svg>/i.exec(svg);
  if (!match) throw new Error("SVG가 아니다");
  return match[1].replace(/<script\b[\s\S]*?<\/script>/gi, "");
}

/**
 * 배경 한 변에 아이콘 한 변이 차지하는 비율. 모양마다 같아 원이든 사각형이든 아이콘이 같은 크기로 앉는다. 배경은
 * 아이콘을 줄이지 않고 아이콘 둘레로 넓힌다. Material Symbols의 그림은 칸의 가운데 약 83%라 원 안에도 들어간다.
 */
const iconShare = 0.7;

function backgroundMarkup(shape: BackgroundShape, box: ViewBox, color: string): string {
  const { x, y, width, height } = box;
  switch (shape) {
    case "none":
      return "";
    case "square":
      return `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" fill="${color}"/>`;
    case "rounded": {
      const r = round(Math.min(width, height) * 0.2);
      return `<rect x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" rx="${r}" fill="${color}"/>`;
    }
    case "circle": {
      const r = round(Math.min(width, height) / 2);
      return `<circle cx="${round(x + width / 2)}" cy="${round(y + height / 2)}" r="${r}" fill="${color}"/>`;
    }
  }
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/**
 * 슬라이드에 넣는 기본 크기(pt). SVG라 넣은 뒤 PowerPoint에서 늘려도 깨지지 않는다. 다만 늘리면 선도 같이 굵어지므로
 * 두께는 넣기 전에 굵기로 고른다.
 */
export const insertSize = 48;

/** 넣는 크기의 단계(pt). 여러 개를 한 번에 넣어도 같은 단계면 같은 크기로 들어간다. */
export const insertSizes = [
  { value: 24, label: "S" },
  { value: 48, label: "M" },
  { value: 72, label: "L" },
  { value: 96, label: "XL" },
] as const;

/**
 * 세트가 준 SVG에 색과 배경을 입혀 슬라이드에 넣을 SVG 한 장을 만든다. 아이콘은 원래 좌표계 그대로 두어 배경이
 * 있든 없든 같은 크기(`insertSize`)로 들어가고, 배경이 있으면 좌표계를 둘레로 넓혀 그 자리에 배경을 깐다. 그래서
 * 배경이 있으면 SVG 전체가 그만큼 크다(width·height). 아이콘의 채움은 `fill`과 `color`(currentColor를 쓰는 세트)
 * 둘로 준다.
 */
export function composeSvg(raw: string, look: IconLook): string {
  const icon = parseViewBox(raw);
  const color = safeColor(look.color, "#000000");
  const background = safeColor(look.backgroundColor, "#ffffff");
  const grow = growthOf(look);
  const box: ViewBox = {
    x: icon.x - (icon.width * (grow - 1)) / 2,
    y: icon.y - (icon.height * (grow - 1)) / 2,
    width: icon.width * grow,
    height: icon.height * grow,
  };
  // 긴 변이 고른 크기다. 가로로 긴 로고는 높이가 그만큼 줄어 네모 안에 작게 들어가지 않는다.
  const size = look.size && look.size > 0 ? look.size : insertSize;
  const long = Math.max(icon.width, icon.height);
  const width = round((size * box.width) / long);
  const height = round((size * box.height) / long);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${round(box.x)} ${round(box.y)} ${round(box.width)} ${round(box.height)}">`,
    backgroundMarkup(look.background, box, background),
    `<g fill="${color}" color="${color}">${innerMarkup(raw)}</g>`,
    `</svg>`,
  ].join("");
}

const white = "#ffffff";

/**
 * 배경 모양을 고를 때 함께 바뀌는 색. 처음 배경은 흰색이라 흰 슬라이드에서 보이지 않으므로, 배경을 켜면 지금 아이콘 색이
 * 배경이 되고 아이콘은 희어진다. 끄면 되돌린다. 배경색을 직접 골랐으면 그 색을 지킨다. 제 색을 지닌 그림(`fixed`)은 옅은
 * 바탕만 깐다.
 */
export function withBackground(
  look: IconLook,
  background: BackgroundShape,
  fixed = false,
): Partial<IconLook> {
  const { color, backgroundColor } = look;
  if (background === "none")
    return look.background !== "none" && !fixed && color === white && backgroundColor !== white
      ? { background, color: backgroundColor, backgroundColor: white }
      : { background };
  if (look.background !== "none" || backgroundColor !== white) return { background };
  if (fixed) return { background, backgroundColor: "#e8edf6" };
  return color === white
    ? { background, backgroundColor: "#1f1f1f" }
    : { background, backgroundColor: color, color: white };
}

/** 배경까지 친 긴 변이 아이콘 긴 변의 몇 배인지. */
export const growthOf = (look: Pick<IconLook, "background">): number =>
  look.background === "none" ? 1 : 1 / iconShare;

/** 만든 SVG의 가로·세로(pt). 슬라이드에 넣을 때 쓴다. 읽지 못한 변은 `insertSize`. */
export function svgBox(svg: string): { width: number; height: number } {
  const read = (attr: string) => {
    const value = Number(new RegExp(`<svg\\b[^>]*?\\s${attr}="([\\d.]+)"`).exec(svg)?.[1]);
    return Number.isFinite(value) && value > 0 ? value : insertSize;
  };
  return { width: read("width"), height: read("height") };
}

/** 만든 SVG의 긴 변(pt). 미리보기 크기에 쓴다. */
export function svgSize(svg: string): number {
  const { width, height } = svgBox(svg);
  return Math.max(width, height);
}

/** `<img src>`에 바로 쓰는 data URL. */
export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
