import { describe, expect, it } from "vite-plus/test";
import { nameFlags } from "./flags.ts";

describe("nameFlags", () => {
  it("나라 코드에 한글·영어 나라 이름을 붙이고, 코드가 아닌 이름은 그대로 둔다", () => {
    const [kr, eu] = nameFlags([
      { name: "kr", tags: [], category: "", popularity: 0 },
      { name: "european-union", tags: [], category: "", popularity: 0 },
    ]);
    expect(kr.ko).toEqual(["대한민국", "국기"]);
    expect(kr.tags).toEqual(["south korea", "flag"]);
    expect(eu.ko).toBeUndefined();
  });
});
