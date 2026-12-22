import { expect, it } from "vite-plus/test";
import { toEnglish, toKorean, words } from "./photo-words.js";

it("아는 낱말을 영어로 옮긴다", () => {
  expect(toEnglish("벚꽃")).toBe("cherry blossom");
  expect(toEnglish("桜の木")).toBe("cherry blossom tree");
  expect(toEnglish("대리석 배경")).toBe("marble background");
});

it("뒤에 붙은 말과 붙여 쓴 말을 푼다", () => {
  expect(toEnglish("산에서 보는 풍경")).toBe("mountain landscape");
  expect(toEnglish("사과나무")).toBe("apple tree");
});

it("로마자는 그대로 두고, 모르는 말은 null이다", () => {
  expect(toEnglish("")).toBe("");
  expect(toEnglish("bäume 2026")).toBe("bäume 2026");
  expect(toEnglish("ai 로봇")).toBe("ai robot");
  expect(toEnglish("쀍")).toBeNull();
});

it("한국어로만 찾는 곳을 위해 거꾸로도 옮긴다", () => {
  expect(toKorean("")).toBe("");
  expect(toKorean("경주 야경")).toBe("경주 야경");
  expect(toKorean("cherry blossom")).toBe("벚꽃");
  expect(toKorean("桜")).toBe("벚꽃");
  expect(toKorean("qwerty")).toBeNull();
});

it("사전에 빈 낱말이 없다", () => {
  for (const [word, english] of words) {
    expect(word.trim()).toBe(word);
    expect(word).not.toBe("");
    expect(english).toMatch(/^[a-z ]+$/);
  }
});
