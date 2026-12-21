import { describe, expect, it } from "vite-plus/test";
import { borrowFromMaterial, vocabulary, type LocalEntry } from "./borrow.ts";

const entry = (name: string, extra: Partial<LocalEntry> = {}): LocalEntry => ({
  name,
  tags: [],
  category: "",
  popularity: 0,
  ...extra,
});

describe("borrowFromMaterial", () => {
  const material = [
    entry("home", { local: { ko: ["집", "홈"] }, tags: ["house"], popularity: 100 }),
    entry("arrow_forward", { local: { ko: ["앞 화살표"] }, popularity: 80 }),
    entry("cloud", { local: { ko: ["구름", "클라우드", "날씨"] }, popularity: 50 }),
  ];

  it("같은 이름은 검색어와 인기도를, 갈래 끝을 뗀 이름은 인기도 절반을 받고, 인기도 순으로 선다", () => {
    const icons = borrowFromMaterial(material, [
      entry("zebra"),
      entry("home-alt-2"),
      entry("arrow-forward"),
    ]);
    expect(icons.map((icon) => [icon.name, icon.popularity, icon.local?.ko])).toEqual([
      ["arrow-forward", 80, ["앞 화살표"]],
      ["home-alt-2", 50, ["집", "홈"]],
      ["zebra", 0, undefined],
    ]);
    expect(icons[1].tags).toEqual(["house"]);
  });

  it("낱말 하나뿐인 이름은 그 낱말이 든 Material 아이콘보다 인기도가 높다", () => {
    const icons = borrowFromMaterial(
      [entry("heart_plus", { local: { ko: ["하트", "하트 추가"] }, popularity: 30 })],
      [entry("heart-plus"), entry("heart"), entry("heart-filled")],
    );
    expect(icons.map((icon) => [icon.name, icon.popularity])).toEqual([
      ["heart", 31],
      ["heart-filled", 31],
      ["heart-plus", 30],
    ]);
  });

  it("맞는 이름이 없으면 낱말마다 한 낱말 아이콘의 앞 한글 검색어 둘을 붙인다", () => {
    const [icon] = borrowFromMaterial(material, [entry("cloud-upload")]);
    expect(icon.local?.ko).toEqual(["구름", "클라우드"]);
    expect(icon.popularity).toBe(0);
  });

  it("한 낱말 아이콘이 없는 낱말은 그 낱말이 든 아이콘 절반 넘게에 나오는 한글 검색어로 뜻을 삼는다", () => {
    const words = vocabulary([
      entry("arrow_back", { local: { ko: ["화살표", "뒤로"] } }),
      entry("arrow_upward", { local: { ko: ["화살표", "위"] } }),
      entry("arrow_drop_down", { local: { ko: ["화살표", "아래", "드롭다운"] } }),
      entry("cloud", { local: { ko: ["구름", "클라우드", "날씨"] } }),
    ]);
    expect(words.get("arrow")).toEqual(["화살표"]);
    expect(words.get("cloud")).toEqual(["구름", "클라우드"]);
    expect(words.has("drop")).toBe(false);
  });
});
