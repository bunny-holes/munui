import { describe, expect, it } from "vite-plus/test";
import type { IconEntry } from "../model/types.js";
import {
  countAcross,
  searchAcross,
  searchIcons,
  searchTerms,
  splitKey,
  type SearchIndex,
} from "./search.util.js";

const icon = (name: string, popularity: number, tags: string[] = [], ko?: string[]): IconEntry => ({
  name,
  tags,
  category: "",
  popularity,
  ...(ko ? { ko } : {}),
});

const icons = [
  icon("home", 100, ["house"], ["집", "홈", "첫 화면", "주택"]),
  icon("home_work", 10, ["office"], ["재택근무", "집", "사무실"]),
  icon("house", 50, ["home"], ["주택", "집", "건물"]),
  icon("search", 90, ["find", "magnifier"], ["검색", "찾기", "돋보기"]),
  icon("saved_search", 20, ["find"], ["저장한 검색", "검색 기록", "저장"]),
  icon("arrow_back", 80, ["left"], ["뒤로", "뒤로 가기", "왼쪽 화살표"]),
];

const names = (list: IconEntry[]) => list.map((entry) => entry.name);

describe("searchTerms", () => {
  it("밑줄·하이픈·띄어쓰기로 나누고 소문자로 만든다", () => {
    expect(searchTerms("  Arrow_back-UP  ")).toEqual(["arrow", "back", "up"]);
  });
});

describe("searchIcons", () => {
  it("빈 검색어는 많이 쓰이는 순 전체다", () => {
    expect(names(searchIcons(icons, " "))).toEqual([
      "home",
      "search",
      "arrow_back",
      "house",
      "saved_search",
      "home_work",
    ]);
  });

  it("이름이 같은 것이 먼저, 낱말이 맞는 것, 태그만 맞는 것 순이다", () => {
    expect(names(searchIcons(icons, "home"))).toEqual(["home", "home_work", "house"]);
  });

  it("모든 낱말이 맞아야 남는다", () => {
    expect(names(searchIcons(icons, "arrow left"))).toEqual(["arrow_back"]);
    expect(names(searchIcons(icons, "arrow office"))).toEqual([]);
  });

  it("태그 앞부분으로도 찾는다", () => {
    expect(names(searchIcons(icons, "magn"))).toEqual(["search"]);
  });

  it("원래 배열을 바꾸지 않는다", () => {
    const before = names(icons);
    searchIcons(icons, "");
    expect(names(icons)).toEqual(before);
  });

  it("한글은 한글 검색어로 찾고, 첫 낱말이 같은 아이콘을 앞에 둔다", () => {
    expect(names(searchIcons(icons, "집"))).toEqual(["home", "house", "home_work"]);
    expect(names(searchIcons(icons, "돋보기"))).toEqual(["search"]);
  });

  it("한글 낱말의 앞만 쳐도, 낱말이 검색어 안에 들어도 찾는다", () => {
    expect(names(searchIcons(icons, "재택"))).toEqual(["home_work"]);
    expect(names(searchIcons(icons, "저장하기"))).toEqual(["saved_search"]);
  });

  it("한글과 영어를 섞어 칠 수 있다", () => {
    expect(names(searchIcons(icons, "집 work"))).toEqual(["home_work"]);
  });

  it("한글 검색어가 없는 아이콘은 한글로 찾지 않는다", () => {
    expect(searchIcons([icon("bolt", 1, ["lightning"])], "번개")).toEqual([]);
  });
});

describe("countAcross", () => {
  const index: SearchIndex = {
    a: [["home", ["집"], [], 10]],
    b: [
      ["home", ["집"], [], 10],
      ["house", ["집", "건물"], ["building"], 5],
    ],
    c: [["star", ["별"], [], 1]],
  };

  it("맞는 아이콘이 있는 세트를 많은 순으로 세고, 지금 세트와 0개는 뺀다", () => {
    expect(countAcross(index, "집", "a")).toEqual([{ id: "b", count: 2 }]);
    expect(countAcross(index, "star", "b")).toEqual([{ id: "c", count: 1 }]);
  });

  it("빈 검색어는 세지 않는다", () => {
    expect(countAcross(index, "  ", "a")).toEqual([]);
  });

  it("전체 세트 검색은 `세트/아이콘`으로 돌려주고, 영어 검색어와 인기도를 쓴다", () => {
    expect(searchAcross(index, "집").map((icon) => icon.name)).toEqual([
      "a/home",
      "b/home",
      "b/house",
    ]);
    expect(searchAcross(index, "building").map((icon) => icon.name)).toEqual(["b/house"]);
    // 검색어가 없으면 세트마다 인기 순으로 한 개씩 돌아가며 섞되, 이미 나온 이름(home)은 뒤로 미룬다.
    expect(searchAcross(index, "").map((icon) => icon.name)).toEqual([
      "a/home",
      "b/house",
      "c/star",
      "b/home",
    ]);
    expect(splitKey("b/house")).toEqual({ setId: "b", name: "house" });
    expect(splitKey("house")).toBeNull();
  });
});
