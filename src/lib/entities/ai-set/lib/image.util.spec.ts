import { describe, expect, it } from "vite-plus/test";
import { cleanGlyphSvg } from "./ai-set.util.js";
import { clearBackground, inkBox, traceGlyph, trimColor, type Pixels } from "./image.util.js";

/** 흰 바탕에 `paint(x, y)`가 준 색을 칠한 그림. */
function picture(size: number, paint: (x: number, y: number) => number[] | null): Pixels {
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const color = paint(x, y);
      if (color) data.set([...color, 255], (y * size + x) * 4);
    }
  return { data, width: size, height: size };
}

const alpha = (pixels: Pixels, x: number, y: number) => pixels.data[(y * pixels.width + x) * 4 + 3];

describe("clearBackground", () => {
  it("가장자리에 이어진 흰 칸만 지우고 그림 안의 흰 칸은 남긴다", () => {
    // 가운데 고리(분홍) 안에 흰 구멍이 있다.
    const ring = picture(40, (x, y) => {
      const d = Math.hypot(x - 20, y - 20);
      return d < 12 && d > 6 ? [240, 150, 160] : null;
    });
    const cleared = clearBackground(ring);
    expect(alpha(cleared, 0, 0)).toBe(0);
    expect(alpha(cleared, 20, 20)).toBe(255);
    expect(alpha(cleared, 20, 10)).toBe(255);
  });
});

describe("clearBackground의 연한 색", () => {
  it("흰 바탕에 아주 연한 파스텔 면도 남긴다", () => {
    // 그림 모델이 그리는 바탕은 아주 조금 회색이다.
    const pale = picture(40, (x, y) =>
      x >= 10 && x < 30 && y >= 10 && y < 30 ? [228, 240, 228] : [251, 251, 250],
    );
    const cleared = clearBackground(pale);
    expect(alpha(cleared, 0, 0)).toBe(0);
    expect(alpha(cleared, 5, 20)).toBe(0);
    expect(alpha(cleared, 20, 20)).toBe(255);
    expect(alpha(cleared, 10, 20)).toBeGreaterThan(0);
  });
});

describe("inkBox, trimColor", () => {
  it("그림 둘레의 정사각형에 여백을 둔다", () => {
    const box = picture(100, (x, y) => (x >= 40 && x < 60 && y >= 30 && y < 70 ? [0, 0, 0] : null));
    const square = inkBox(box, (data, at) => data[at] < 128);
    expect(square.size).toBe(Math.ceil(40 / 0.84));
    expect(square.x + square.size / 2).toBeCloseTo(50, 0);
    expect(square.y + square.size / 2).toBeCloseTo(50, 0);
    const trimmed = trimColor(box);
    expect(trimmed.width).toBe(square.size);
    expect(alpha(trimmed, 0, 0)).toBe(0);
  });
});

describe("traceGlyph", () => {
  it("검정 모양을 저장할 수 있는 SVG 패스로 딴다", async () => {
    const square = picture(64, (x, y) =>
      x >= 16 && x < 48 && y >= 16 && y < 48 ? [10, 10, 10] : null,
    );
    const svg = await traceGlyph(square);
    expect(svg).not.toBeNull();
    expect(cleanGlyphSvg(svg!)).toBe(svg);
    expect(svg).toMatch(
      /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="\d+ \d+ \d+ \d+"><path d="M/,
    );
    expect(svg).not.toContain("fill");
  });

  it("그릴 것이 없으면 null이다", async () => {
    expect(await traceGlyph(picture(32, () => null))).toBeNull();
  });
});
