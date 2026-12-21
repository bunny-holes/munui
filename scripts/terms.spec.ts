import { describe, expect, it } from "vite-plus/test";
import { cleanTerms, parseAnswer } from "./terms.ts";

const home = { name: "home", tags: ["house"], category: "", popularity: 0 };

describe("cleanTerms", () => {
  it("그 언어의 글자가 아닌 것(영어, 로마자, 다른 나라 글자)과 겹친 것을 버린다", () => {
    expect(
      cleanTerms("ja", home, ["家", "ホーム", "home", "ie", "집", "「家」", "ﾎｰﾑ", "家", 3]),
    ).toEqual(["家", "ホーム"]);
  });

  it("라틴 글자 언어는 영어 이름·태그와 같은 것만 뺀다", () => {
    expect(cleanTerms("fr", home, ["maison", "House", "accueil", "домой"])).toEqual([
      "maison",
      "accueil",
    ]);
  });

  it("배열이 아니면 빈 것이다", () => {
    expect(cleanTerms("ko", home, "집")).toEqual([]);
  });
});

describe("parseAnswer", () => {
  it("```json 울타리와 앞뒤 말을 벗긴다", () => {
    expect(parseAnswer('여기 있습니다\n```json\n{"home": ["家"]}\n```')).toEqual({ home: ["家"] });
    expect(parseAnswer('{"a": []}')).toEqual({ a: [] });
  });

  it("빈 답이나 JSON이 아닌 답은 던져 다시 묻게 한다", () => {
    expect(() => parseAnswer("")).toThrow();
    expect(() => parseAnswer("[1, 2]")).toThrow();
  });
});
