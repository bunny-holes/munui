import { describe, expect, it } from "vite-plus/test";
import {
  composeFlag,
  flagCodes,
  flagName,
  flagsOf,
  frequentFlags,
  popularFlags,
  searchFlags,
} from "../index.js";

const raw =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><path d="M0 0h1v1z"/></svg>';
const square = raw.replace("640 480", "512 512");

describe("국기 이름", () => {
  it("코드가 겹치지 않고, 어느 언어로든 이름이 있다", () => {
    expect(new Set(flagCodes).size).toBe(flagCodes.length);
    for (const code of flagCodes)
      for (const language of ["ko", "en", "ja", "de"])
        // 이름을 모르면 두 글자 코드가 그대로 나온다.
        expect(flagName(code, language), `${code} ${language}`).not.toMatch(/^[A-Z]{2}$/);
    expect(flagName("kr", "ko")).toBe("대한민국");
    expect(flagName("hk", "ko")).toBe("홍콩");
    expect(flagName("gb-sct", "ja")).toBe("スコットランド");
  });

  it("대륙 안에서는 그 언어의 이름 차례다", () => {
    expect(flagsOf("asia", "ko").indexOf("np")).toBeLessThan(flagsOf("asia", "ko").indexOf("kr"));
    expect(flagsOf("world", "ko")[0]).toBe("un");
  });

  it("맨 앞은 최근 넣은 국기고, 없어진 코드는 버린다", () => {
    expect(frequentFlags(["br", "kr", "zz"]).slice(0, 3)).toEqual(["br", "kr", "us"]);
    expect(frequentFlags([])).toEqual(popularFlags);
  });
});

describe("국기 찾기", () => {
  it.each([
    ["일본", "ko", "jp"],
    ["일본 국기", "ko", "jp"],
    ["호주", "ko", "au"],
    ["한국", "ko", "kr"],
    ["터키", "ko", "tr"],
    ["남아공", "ko", "za"],
    ["유럽연합", "ko", "eu"],
    ["germany", "ko", "de"],
    ["us", "ko", "us"],
    ["영국", "ko", "gb"],
    ["アメリカ", "ja", "us"],
    ["flag of france", "en", "fr"],
    ["french flag", "en", "fr"],
    ["한국 국기", "ko", "kr"],
    ["기니", "ko", "gn"],
    ["France flag", "en", "fr"],
  ])("%s (%s)", (query, language, first) => {
    expect(searchFlags(query, language)[0]).toBe(first);
  });

  it("빈 검색어는 아무것도 찾지 않는다", () => {
    expect(searchFlags("  ", "ko")).toEqual([]);
  });
});

describe("composeFlag", () => {
  it("원은 정사각 그림을 원으로 자르고 긴 변이 고른 크기다", () => {
    const svg = composeFlag(square, { shape: "circle", outline: true, size: 48 });
    expect(svg).toContain('width="48" height="48"');
    expect(svg).toContain('<circle cx="256" cy="256" r="256"/>');
    expect(svg).toContain("stroke-opacity");
  });

  it("사각형은 4:3을 지키고, 테두리를 끄면 선이 없다", () => {
    const svg = composeFlag(raw, { shape: "rounded", outline: false, size: 96 });
    expect(svg).toContain('width="96" height="72"');
    expect(svg).toContain('rx="67"');
    expect(svg).not.toContain("stroke");
  });
});
