import { describe, expect, it } from "vite-plus/test";
import { parse } from "./iconify.ts";

describe("iconify parse", () => {
  it("이름을 갈래로 묶고, 기본 갈래가 없는 것과 숨긴 것은 빼고, 없는 갈래는 inert로 적는다", () => {
    const json = JSON.stringify({
      width: 24,
      height: 24,
      icons: {
        home: { body: "a" },
        "home-filled": { body: "b" },
        star: { body: "c", width: 48 },
        "only-filled": { body: "d" },
        old: { body: "e", hidden: true },
      },
      categories: { Buildings: ["home"] },
    });
    const result = parse(
      {
        prefix: "x",
        title: "X",
        homepage: "",
        license: { name: "MIT", url: "" },
        variants: [
          { value: "outline", label: "Outline", suffix: "" },
          { value: "filled", label: "Filled", suffix: "-filled" },
        ],
      },
      json,
    );
    expect(result.icons).toEqual([
      { name: "home", tags: ["buildings"], category: "Buildings", popularity: 0 },
      { name: "star", tags: [], category: "", popularity: 0, inert: { style: ["filled"] } },
    ]);
    expect(result.bodies).toEqual({ home: "a", "home-filled": "b", star: "c" });
    expect(result.sizes).toEqual({ star: [48, 24] });
  });

  it("따로 나온 판 묶음을 이름 끝을 붙여 갈래로 합치고, 그 묶음의 기본 크기를 그림마다 적는다", () => {
    const result = parse(
      {
        prefix: "x",
        title: "X",
        homepage: "",
        license: { name: "MIT", url: "" },
        merge: [{ prefix: "x-solid", suffix: "-solid" }],
        variants: [
          { value: "outline", label: "Outline", suffix: "" },
          { value: "solid", label: "Solid", suffix: "-solid" },
        ],
      },
      JSON.stringify({
        width: 24,
        height: 24,
        icons: { home: { body: "a" }, star: { body: "s" } },
      }),
      [JSON.stringify({ width: 48, height: 48, icons: { home: { body: "b" } } })],
    );
    expect(result.bodies).toEqual({ home: "a", "home-solid": "b", star: "s" });
    expect(result.sizes).toEqual({ "home-solid": [48, 48] });
    expect(result.icons.find((icon) => icon.name === "star")?.inert).toEqual({ style: ["solid"] });
  });
});
