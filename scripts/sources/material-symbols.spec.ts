import { describe, expect, it } from "vite-plus/test";
import { cleanTags, parse } from "./material-symbols.ts";

const legacy = [
  "Material Icons",
  "Material Icons Outlined",
  "Material Icons Round",
  "Material Icons Sharp",
  "Material Icons Two Tone",
];

const response =
  ")]}'\n" +
  JSON.stringify({
    host: "fonts.gstatic.com",
    icons: [
      {
        name: "home",
        popularity: 10,
        categories: ["UI actions"],
        tags: ["House", "home", "find", "find icon"],
        unsupported_families: legacy,
      },
      {
        name: "search",
        popularity: 20,
        categories: [],
        tags: [],
        unsupported_families: legacy,
      },
      {
        name: "old_only",
        popularity: 99,
        categories: [],
        tags: [],
        unsupported_families: ["Material Symbols Outlined", "Material Symbols Rounded"],
      },
    ],
  });

describe("parse", () => {
  it("앞의 )]}' 줄을 건너뛰고, Symbols에 없는 아이콘은 빼고, 많이 쓰이는 순으로 둔다", () => {
    expect(parse(response)).toEqual([
      { name: "search", tags: [], category: "", popularity: 20 },
      { name: "home", tags: ["house", "find"], category: "UI actions", popularity: 10 },
    ]);
  });
});

describe("cleanTags", () => {
  it("이름과 같은 태그, 다른 태그에 ' icon'만 붙인 태그를 뺀다", () => {
    expect(cleanTags("home", ["home", "door icon", "find", "find icon"])).toEqual([
      "door icon",
      "find",
    ]);
  });
});
