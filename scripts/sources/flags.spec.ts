import { describe, expect, it } from "vite-plus/test";
import { flagCodes } from "../../src/lib/entities/flag/index.js";
import { flagEntries, flagFiles } from "./flags.ts";

describe("국기 세트", () => {
  it("언어마다 나라 이름과 대륙, 다른 이름을 검색어로 붙이고 흔히 쓰는 국기를 앞에 둔다", () => {
    const list = flagEntries(["ko", "ja", "fr", "en"]);
    const kr = list.find((icon) => icon.name === "kr")!;
    expect(kr.local?.ko).toEqual(["대한민국", "국기", "한국", "남한", "태극기", "아시아"]);
    expect(kr.local?.ja?.slice(0, 2)).toEqual(["韓国", "国旗"]);
    expect(kr.local?.fr).toEqual(["Corée du Sud"]);
    expect(kr.local?.en).toBeUndefined();
    expect(kr.tags).toEqual(["south korea", "flag", "korea", "korean", "asia"]);
    expect(list.reduce((a, b) => (b.popularity > a.popularity ? b : a)).name).toBe("kr");
  });

  it("국기마다 네 모양을 테두리 있는 것과 없는 것으로 내고, 원본에 없으면 던진다", () => {
    const bodies = Object.fromEntries(
      flagCodes.flatMap((code) => [
        [`${code}-1x1`, "<path/>"] as const,
        [`${code}-4x3`, "<path/>"] as const,
      ]),
    );
    const files = flagFiles({ bodies, size: [640, 480] });
    expect(files).toHaveLength(flagCodes.length * 8);
    expect(files.map(([path]) => path)).toContain("rect-plain/kr.svg");
    expect(() => flagFiles({ bodies: {} })).toThrow("국기 그림이 없다");
  });
});
