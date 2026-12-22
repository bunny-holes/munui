import { describe, expect, it } from "vite-plus/test";
import { arrange, aroundCenter, fitInside, wideSlide } from "./slide-layout.js";

const icon = { width: 48, height: 48 };

describe("arrange", () => {
  it("한 개는 슬라이드 가운데에 둔다", () => {
    expect(arrange([icon], wideSlide)).toEqual([{ ...icon, left: 456, top: 246 }]);
  });
  it("같은 간격으로 한 줄에 놓고 줄을 가운데에 맞춘다", () => {
    const boxes = arrange([icon, icon, icon], wideSlide);
    expect(boxes.map((box) => box.left)).toEqual([384, 456, 528]);
    expect(new Set(boxes.map((box) => box.top)).size).toBe(1);
  });
  it("폭의 80%를 넘으면 줄을 바꾸고 슬라이드를 벗어나지 않는다", () => {
    const boxes = arrange(
      Array.from({ length: 14 }, () => icon),
      wideSlide,
    );
    expect(new Set(boxes.map((box) => box.top)).size).toBe(2);
    expect(Math.min(...boxes.map((box) => box.left))).toBeGreaterThan(0);
  });
});

it("비율을 지키며 틀 가운데에 맞춘다", () => {
  expect(
    fitInside({ width: 200, height: 100 }, { left: 10, top: 20, width: 100, height: 100 }),
  ).toEqual({ left: 10, top: 45, width: 100, height: 50 });
});

it("배경이 붙어 커져도 가운데가 그대로다", () => {
  expect(
    aroundCenter({ width: 80, height: 80 }, 100, { left: 0, top: 0, width: 50, height: 50 }),
  ).toEqual({ left: -25, top: -25, width: 100, height: 100 });
});
