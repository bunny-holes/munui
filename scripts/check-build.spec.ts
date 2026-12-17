import { describe, expect, it } from "vite-plus/test";
import { brokenMotionRules } from "./check-build.ts";

describe("brokenMotionRules", () => {
  it("풀어 쓴 길이가 남은 압축 CSS는 통과한다", () => {
    const css =
      "@media (prefers-reduced-motion:no-preference){.m.svelte-p0bgs7{animation-duration:8s;animation-timing-function:ease-in-out;animation-iteration-count:infinite}.typed.svelte-p0bgs7{animation-name:svelte-p0bgs7-typed}}";
    expect(brokenMotionRules(css)).toEqual([]);
  });

  it("압축이 축약형을 animation:none으로 줄인 규칙을 잡는다", () => {
    expect(brokenMotionRules(".m.svelte-p0bgs7{animation:none}")).toEqual([
      ".m.svelte-p0bgs7{animation:none}",
    ]);
  });

  it("규칙이 아예 없으면 알린다", () => {
    expect(brokenMotionRules(".typed.svelte-p0bgs7{scale:0 1}")).toHaveLength(1);
  });
});
