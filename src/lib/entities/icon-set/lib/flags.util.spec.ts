import { describe, expect, it } from "vite-plus/test";
import type { OptionValues } from "../model/types.js";
import { flagSet, lookOn, movedIcon } from "./flags.util.js";
import { iconSets } from "./registry.util.js";

describe("국기 세트", () => {
  it("모양과 테두리마다 다른 파일을 가리킨다", () => {
    expect(flagSet.svgUrl("kr", { style: "rect", outline: true })).toBe("sets/flags/rect/kr.svg");
    expect(flagSet.svgUrl("kr", { outline: false })).toBe("sets/flags/circle-plain/kr.svg");
  });

  it("국기 뒤에는 배경을 치지 않는다", () => {
    const look = { color: "#111111", background: "circle", backgroundColor: "#ffffff" } as const;
    expect(lookOn(flagSet, look).background).toBe("none");
    expect(lookOn(iconSets[0], look)).toBe(look);
  });

  it.each([
    ["circle-flags", "us", {}, "flags", "us", "circle"],
    ["circle-flags", "european-union", {}, "flags", "eu", "circle"],
    ["flag", "kr", { style: "4x3" }, "flags", "kr", "rect"],
    ["flag", "kr", { style: "1x1" }, "flags", "kr", "square"],
    ["flagpack", "gb-eng", {}, "flags", "gb-eng", "rect"],
    ["circle-flags", "us-ca", {}, "circle-flags", "us-ca", undefined],
    ["tabler", "flag", {}, "tabler", "flag", undefined],
  ])("%s/%s를 지금 자리로 옮긴다", (setId, name, values, set, to, style) => {
    const moved = movedIcon({ setId, name, values: values as OptionValues });
    expect([moved.setId, moved.name, moved.values.style]).toEqual([set, to, style]);
  });
});
