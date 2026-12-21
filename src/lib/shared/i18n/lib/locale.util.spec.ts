import { describe, expect, it } from "vite-plus/test";
import { format, splitAt } from "./format.util.js";
import { isRtl, languageOf, languages, officeLanguages } from "./locale.util.js";

describe("languageOf", () => {
  it("언어 태그를 앞 낱말로 줄이고, 중국어는 간체·번체로, 노르웨이어는 nb로 모은다", () => {
    expect(languageOf("ja-JP")).toBe("ja");
    expect(languageOf("KO_kr")).toBe("ko");
    expect(languageOf("zh-CN")).toBe("zh-hans");
    expect(languageOf("zh-TW")).toBe("zh-hant");
    expect(languageOf("zh-Hant-HK")).toBe("zh-hant");
    expect(languageOf("no")).toBe("nb");
    expect(languageOf("sr-Latn-RS")).toBe("sr");
    expect(languageOf("")).toBe("en");
  });

  it("Office 표시 언어 마흔셋을 겹침 없는 언어 이름으로 줄인다", () => {
    expect(officeLanguages).toHaveLength(43);
    expect(languages).toContain("pt");
    expect(languages).toContain("zh-hans");
    expect(new Set(languages).size).toBe(languages.length);
  });

  it("아랍어와 히브리어는 오른쪽에서 쓴다", () => {
    expect(isRtl("ar-SA")).toBe(true);
    expect(isRtl("he")).toBe(true);
    expect(isRtl("ja")).toBe(false);
  });
});

describe("format", () => {
  it("자리에 값을 넣고, 값이 없는 자리는 그대로 둔다", () => {
    expect(format("{set}에는 {count}개", { set: "Lucide", count: 3 })).toBe("Lucide에는 3개");
    expect(format("{missing}", {})).toBe("{missing}");
  });

  it("자리 앞뒤로 나눈다", () => {
    expect(splitAt("No icons in {set} match {query}.", "query", { set: "Lucide" })).toEqual([
      "No icons in Lucide match ",
      ".",
    ]);
    expect(splitAt("{query}がありません", "query")).toEqual(["", "がありません"]);
  });
});
