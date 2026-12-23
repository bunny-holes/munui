import { describe, expect, it } from "vite-plus/test";
import type { IconEntry } from "../model/types.js";
import {
  countAcross,
  joinIndex,
  normalizeText,
  searchAcross,
  searchIcons,
  searchTerms,
  splitKey,
  type SearchIndex,
} from "./search.util.js";

const icon = (
  name: string,
  popularity: number,
  tags: string[] = [],
  terms?: string[],
): IconEntry => ({
  name,
  tags,
  category: "",
  popularity,
  ...(terms ? { terms } : {}),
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
      // 같은 그림(home)은 하나만 앞에 두고 나머지는 뒤로 미룬다.
      "a/home",
      "b/house",
      "b/home",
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

describe("다른 언어", () => {
  it("대소문자, 전각, 악센트, 아랍어 모음 부호를 맞추고 가타카나는 히라가나로 모은다", () => {
    expect(normalizeText("Ｃａｆé")).toBe("cafe");
    expect(normalizeText("Ärger İstanbul")).toBe("arger istanbul");
    expect(normalizeText("بَيْت")).toBe("بيت");
    expect(normalizeText("ホーム")).toBe("ほーむ");
    expect(normalizeText("ｶﾞｲﾄﾞ")).toBe("がいど");
    // 한글과 일본어 탁음, 태국어 모음 부호는 그대로다.
    expect(normalizeText("첫 화면")).toBe("첫 화면");
    expect(normalizeText("が")).toBe("が");
    expect(normalizeText("บ้าน")).toBe("บ้าน");
  });

  const local = [
    icon("home", 100, ["house"], ["家", "ほーむ", "住宅"]),
    icon("garage_home", 10, ["car"], ["車庫", "がれーじ"]),
    icon("cottage", 40, [], ["小屋", "家屋"]),
    icon("store", 30, [], ["maison de commerce", "magasin"]),
  ];

  it("띄어 쓰지 않는 말은 한 글자도 낱말 안에서 찾고, 검색어 안에 든 한자 낱말도 찾는다", () => {
    expect(names(searchIcons(local, "家"))).toEqual(["home", "cottage"]);
    expect(names(searchIcons(local, "赤い家"))).toEqual(["home"]);
    expect(names(searchIcons(local, "庫"))).toEqual(["garage_home"]);
  });

  it("가타카나로 쳐도 히라가나로 쳐도 맞는다", () => {
    expect(names(searchIcons(local, "ホーム"))).toEqual(["home"]);
    expect(names(searchIcons(local, "ほー"))).toEqual(["home"]);
  });

  it("라틴 글자 낱말은 영어가 먼저이고, 맞지 않으면 그 언어의 검색어에서 찾는다", () => {
    expect(names(searchIcons(local, "house"))).toEqual(["home"]);
    expect(names(searchIcons(local, "Magasin"))).toEqual(["store"]);
    expect(names(searchIcons(local, "maison"))).toEqual(["store"]);
  });

  it("아랍어처럼 오른쪽에서 쓰는 말도 모음 부호와 상관없이 찾는다", () => {
    const arabic = [icon("home", 1, [], [normalizeText("بَيْت"), "منزل"])];
    expect(names(searchIcons(arabic, "بيت"))).toEqual(["home"]);
    expect(names(searchIcons(arabic, "مَنْزِل"))).toEqual(["home"]);
  });

  it("언어와 상관없는 찾기 목록에 한 언어의 검색어를 차례대로 끼운다", () => {
    expect(
      joinIndex(
        {
          a: [
            ["home", ["house"], 10],
            ["star", [], 5],
          ],
          b: [["cloud", [], 1]],
        },
        { a: [["家"], []] },
      ),
    ).toEqual({
      a: [
        ["home", ["家"], ["house"], 10],
        ["star", [], [], 5],
      ],
      b: [["cloud", [], [], 1]],
    });
  });
});

describe("뜻 표로 읽은 검색어", () => {
  const known = (word: string) => ["파일", "저장"].includes(word);
  const list = [
    icon("asterisk", 90, ["star"], ["별표", "아스테리스크"]),
    icon("warning", 80, ["alert"], ["경고"]),
    icon("person_add", 70, ["user"], ["사용자 추가"]),
    icon("save", 60, [], ["파일저장"]),
  ];

  it("글자만 겹치는 낱말은 빼고, 아는 낱말끼리 붙은 것은 맞춘다", () => {
    expect(names(searchIcons(list, "리스크"))).toEqual(["asterisk"]);
    expect(names(searchIcons(list, "리스크", { english: "risk", known }))).toEqual(["warning"]);
    expect(names(searchIcons(list, "저장", { english: "save", known }))).toEqual(["save"]);
  });

  it("상표는 로고라는 말을 붙여도 이름만 있는 아이콘을 찾는다", () => {
    const icons = [icon("kakaotalk", 1, [], []), icon("chat", 9, [], [])];
    const known = () => false;
    for (const english of ["kakaotalk", "kakaotalk logo design", "kakaotalk logo"])
      expect(
        searchIcons(icons, "카카오톡 로고", { english, known }).map(({ name }) => name),
      ).toEqual(["kakaotalk"]);
  });

  it("그 뜻으로 흔히 그리는 물건으로 찾는다", () => {
    expect(names(searchIcons(list, "채용", { english: "recruitment", known }))).toEqual([
      "person_add",
    ]);
  });
});

describe("searchAcross의 차례", () => {
  it("같은 그림은 하나만 먼저 놓고 나머지 세트의 것은 뒤에 둔다", () => {
    const list = [
      icon("a/trending-up", 3, [], ["성장"]),
      icon("b/trending-up-filled", 2, [], ["성장"]),
      icon("c/rocket", 1, [], ["성장"]),
    ];
    expect(names(searchAcross(list, "성장"))).toEqual([
      "a/trending-up",
      "c/rocket",
      "b/trending-up-filled",
    ]);
  });
});
