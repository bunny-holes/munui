import { describe, expect, it } from "vite-plus/test";
import { nameFlags } from "./flags.ts";

describe("nameFlags", () => {
  it("나라 코드에 언어마다 나라 이름과 영어 나라 이름을 붙이고, 코드가 아닌 이름은 그대로 둔다", () => {
    const [kr, eu] = nameFlags(
      [
        { name: "kr", tags: [], category: "", popularity: 0 },
        { name: "european-union", tags: [], category: "", popularity: 0 },
      ],
      ["ko", "ja", "fr"],
    );
    expect(kr.local?.ko).toEqual(["대한민국", "국기"]);
    expect(kr.local?.ja).toEqual(["韓国", "国旗"]);
    expect(kr.local?.fr).toEqual(["Corée du Sud"]);
    expect(kr.tags).toEqual(["south korea", "flag"]);
    expect(eu.local).toBeUndefined();
  });
});
