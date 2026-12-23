import { describe, expect, it } from "vite-plus/test";
import type { IconLook } from "../model/types.js";
import {
  composeSvg,
  safeColor,
  svgBox,
  svgDataUrl,
  svgSize,
  withBackground,
} from "./compose.util.js";

// Google이 주는 Material Symbols SVG와 같은 모양(viewBox가 음수에서 시작한다).
const material =
  '<svg xmlns="http://www.w3.org/2000/svg" height="48" viewBox="0 -960 960 960" width="48"><path d="M240-200h120v-240h240v240h120v-360L480-740 240-560v360Z"/></svg>';

const look = (change: Partial<IconLook> = {}): IconLook => ({
  color: "#1f1f1f",
  background: "none",
  backgroundColor: "#ffffff",
  ...change,
});

describe("safeColor", () => {
  it("#rrggbb만 받고 소문자로 만든다", () => {
    expect(safeColor("#ABCDEF", "#000000")).toBe("#abcdef");
    expect(safeColor('red" onload="x', "#000000")).toBe("#000000");
    expect(safeColor("#fff", "#000000")).toBe("#000000");
  });
});

describe("composeSvg", () => {
  it("배경 없이 색만 입힌다", () => {
    expect(composeSvg(material, look({ color: "#3366CC" }))).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 -960 960 960">' +
        '<g fill="#3366cc" color="#3366cc"><path d="M240-200h120v-240h240v240h120v-360L480-740 240-560v360Z"/></g>' +
        "</svg>",
    );
  });

  it.each(["square", "rounded", "circle"] as const)(
    "%s 배경은 아이콘을 줄이지 않고 같은 비율로 둘레에 넓힌다",
    (background) => {
      const svg = composeSvg(material, look({ background, backgroundColor: "#ffcc00" }));
      // 아이콘(0 -960 960 960)은 변환 없이 그대로, 좌표계는 960/0.7 ≈ 1371.429로 가운데에서 넓힌다.
      expect(svg).toContain('viewBox="-205.714 -1165.714 1371.429 1371.429"');
      expect(svg).toContain('width="68.571" height="68.571"');
      expect(svg).not.toContain("transform");
      expect(svgSize(svg)).toBe(68.571);
    },
  );

  it("원은 넓힌 좌표계 가운데에, 둥근 사각형은 짧은 변의 20%로 모서리를 깎는다", () => {
    expect(
      composeSvg(material, look({ background: "circle", backgroundColor: "#ffcc00" })),
    ).toContain('<circle cx="480" cy="-480" r="685.714" fill="#ffcc00"/>');
    expect(composeSvg(material, look({ background: "rounded" }))).toContain(
      'rx="274.286" fill="#ffffff"/>',
    );
  });

  it("배경이 없으면 48pt 그대로다", () => {
    expect(svgSize(composeSvg(material, look()))).toBe(48);
  });

  it("크기를 고르면 긴 변이 그 크기(pt)이고, 배경은 그 둘레로 같은 비율만큼 넓어진다", () => {
    expect(svgSize(composeSvg(material, { ...look(), size: 96 }))).toBe(96);
    expect(svgSize(composeSvg(material, { ...look(), size: 24 }))).toBe(24);
    const framed = composeSvg(material, { ...look(), size: 24, background: "circle" });
    expect(svgSize(framed)).toBeCloseTo(24 / 0.7, 2);
  });

  it("가로로 긴 그림은 긴 변이 48pt이고 세로는 비율대로 줄어든다", () => {
    const wide =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 50"><path d="M0 0"/></svg>';
    expect(svgBox(composeSvg(wide, look()))).toEqual({ width: 48, height: 12 });
    expect(svgSize(composeSvg(wide, look()))).toBe(48);
  });

  it("viewBox가 없으면 width와 height로 좌표계를 만든다", () => {
    const svg = composeSvg('<svg width="24" height="24"><path d="M0 0h24v24H0z"/></svg>', look());
    expect(svg).toContain('viewBox="0 0 24 24"');
  });

  it("script는 빼고 넣는다", () => {
    const svg = composeSvg(
      '<svg viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0"/></svg>',
      look(),
    );
    expect(svg).not.toContain("script");
  });

  it("SVG가 아니면 던진다", () => {
    expect(() => composeSvg("<html></html>", look())).toThrow();
  });
});

describe("withBackground", () => {
  it("처음 켜면 아이콘 색이 배경이 되고 아이콘은 희어지며, 끄면 되돌아온다", () => {
    const before = look({ color: "#2255bb" });
    const on = { ...before, ...withBackground(before, "circle") };
    expect(on).toEqual(
      look({ color: "#ffffff", background: "circle", backgroundColor: "#2255bb" }),
    );
    expect({ ...on, ...withBackground(on, "none") }).toEqual(before);
  });

  it("모양만 바꾸거나 배경색을 골라 두었으면 색을 건드리지 않는다", () => {
    const on = look({ background: "circle", backgroundColor: "#ffcc00" });
    expect(withBackground(on, "square")).toEqual({ background: "square" });
    expect(withBackground({ ...on, background: "none" }, "square")).toEqual({
      background: "square",
    });
  });

  it("제 색을 지닌 그림은 옅은 바탕만 깔고 아이콘 색은 그대로다", () => {
    expect(withBackground(look(), "rounded", true)).toEqual({
      background: "rounded",
      backgroundColor: "#e8edf6",
    });
  });
});

describe("svgDataUrl", () => {
  it("img src에 쓸 수 있게 인코딩한다", () => {
    expect(svgDataUrl('<svg a="#"/>')).toBe(
      "data:image/svg+xml;charset=utf-8,%3Csvg%20a%3D%22%23%22%2F%3E",
    );
  });
});
