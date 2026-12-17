import { describe, expect, it } from "vite-plus/test";
import { materialSymbols, materialVariant } from "./material-symbols.util.js";
import { defaultValues } from "./registry.util.js";

// 아래 주소 규칙은 2026-12-16에 fonts.gstatic.com에 직접 물어 확인했다: `wght500fill1`은 200, `fill1wght500`과
// `wght400`, `wght450`은 404다.
describe("materialVariant", () => {
  it("모두 기본값이면 default", () => {
    expect(materialVariant(defaultValues(materialSymbols))).toBe("default");
  });

  it("wght, fill 순으로 붙이고 기본값은 뺀다", () => {
    expect(materialVariant({ weight: 500, fill: true })).toBe("wght500fill1");
    expect(materialVariant({ weight: 300 })).toBe("wght300");
    expect(materialVariant({ fill: true })).toBe("fill1");
  });

  it("목록에 없는 값은 기본값으로 본다", () => {
    expect(materialVariant({ weight: 450 })).toBe("default");
  });
});

describe("materialSymbols.svgUrl", () => {
  it("스타일과 변형으로 주소를 만들고 광학 크기는 48이다", () => {
    expect(materialSymbols.svgUrl("home", { style: "rounded", weight: 700, fill: true })).toBe(
      "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsrounded/home/wght700fill1/48px.svg",
    );
  });

  it("굵기만 넣기 판에 꺼내고, 단계 이름을 붙인다", () => {
    const panel = materialSymbols.options.filter(
      (option) => option.kind === "choice" && option.placement === "panel",
    );
    expect(panel.map((option) => option.key)).toEqual(["weight"]);
    expect(panel[0].kind === "choice" && panel[0].choices.map((choice) => choice.label)).toEqual([
      "100 Thin",
      "200 ExtraLight",
      "300 Light",
      "400 Regular",
      "500 Medium",
      "600 SemiBold",
      "700 Bold",
    ]);
    expect(materialSymbols.options.map((option) => option.key)).toEqual([
      "style",
      "fill",
      "weight",
    ]);
  });

  it("기본값이면 Outlined, default, 48px", () => {
    expect(materialSymbols.svgUrl("home", defaultValues(materialSymbols))).toBe(
      "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined/home/default/48px.svg",
    );
  });
});
