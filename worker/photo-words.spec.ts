import { expect, it } from "vite-plus/test";
import { toKorean, words } from "./photo-words.js";

it("한국어로만 찾는 곳을 위해 거꾸로 옮긴다", () => {
  expect(toKorean("", null)).toBe("");
  expect(toKorean("경주 야경", "gyeongju night view")).toBe("경주 야경");
  expect(toKorean("cherry blossom", "cherry blossom")).toBe("벚꽃");
  expect(toKorean("桜", "cherry blossom")).toBe("벚꽃");
  expect(toKorean("qwerty", "qwerty")).toBeNull();
});

it("사전에 빈 낱말이 없다", () => {
  for (const [word, english] of words) {
    expect(word).not.toBe("");
    expect(english).toMatch(/^[a-z ]+$/);
  }
});
