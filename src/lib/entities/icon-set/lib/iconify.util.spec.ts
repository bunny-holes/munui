import { describe, expect, it } from "vite-plus/test";
import { iconifySet, iconifySvg, rememberCatalog, type IconifySpec } from "./iconify.util.js";

const spec: IconifySpec = {
  prefix: "fixture",
  title: "Fixture",
  homepage: "https://example.com",
  license: { name: "MIT", url: "https://example.com/license" },
  variants: [
    { value: "outline", label: "Outline", suffix: "" },
    { value: "filled", label: "Filled", suffix: "-filled" },
  ],
};

describe("iconifySet", () => {
  rememberCatalog({
    set: "fixture",
    source: "fixture",
    icons: [{ name: "home", tags: [], category: "", popularity: 0 }],
    bodies: { home: '<path d="M1 1"/>', "home-filled": '<path d="M2 2"/>', wide: "<g/>" },
    size: [24, 24],
    sizes: { wide: [48, 24] },
  });

  it("목록에 실린 그림으로 SVG를 만들고, 크기가 다른 그림은 제 크기를 쓴다", () => {
    expect(iconifySvg("fixture", "home")).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1 1"/></svg>',
    );
    expect(iconifySvg("fixture", "wide")).toContain('viewBox="0 0 48 24"');
    expect(iconifySvg("fixture", "none")).toBeNull();
  });

  it("스타일 갈래는 이름 끝으로 고르고, 첫 갈래가 기본이다", () => {
    const set = iconifySet(spec);
    expect(set.options).toEqual([expect.objectContaining({ key: "style", default: "outline" })]);
    expect(decodeURIComponent(set.svgUrl("home", { style: "filled" }))).toContain("M2 2");
    expect(decodeURIComponent(set.svgUrl("home", { style: "outline" }))).toContain("M1 1");
    expect(decodeURIComponent(set.svgUrl("wide", { style: "filled" }))).toContain("<g/>");
  });
});
