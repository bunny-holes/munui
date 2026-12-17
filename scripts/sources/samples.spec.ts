import { describe, expect, it } from "vite-plus/test";
import { pickSamples } from "./samples.ts";

const icon = (name: string) => ({ name, tags: [], category: "", popularity: 0 });

describe("pickSamples", () => {
  it("뜻마다 그 세트의 이름을 골라 여섯을 채우고, 견본의 갈래 그림만 싣는다", () => {
    const samples = pickSamples(
      {
        icons: ["zebra", "user", "house", "star", "cog", "magnifier", "heart", "x"].map(icon),
        bodies: { house: "a", "house-filled": "b", "household-x": "z", zebra: "c" },
        size: [24, 24],
      },
      ["", "-filled"],
    );
    expect(samples.names).toEqual(["house", "magnifier", "star", "heart", "cog", "user"]);
    expect(samples.count).toBe(8);
    expect(samples.bodies).toEqual({ house: "a", "house-filled": "b" });
  });

  it("뜻이 맞지 않는 세트는 목록 앞에서 채우고, 그림이 없는 세트는 이름만 싣는다", () => {
    const samples = pickSamples({ icons: ["kr", "a", "b", "c", "d", "e", "f"].map(icon) });
    expect(samples.names).toEqual(["kr", "a", "b", "c", "d", "e"]);
    expect(samples.bodies).toBeUndefined();
  });
});
