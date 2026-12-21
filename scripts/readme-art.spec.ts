import { describe, expect, it } from "vite-plus/test";
import { findBody, koreanCount, scopeIds, setsArt } from "./readme-art.ts";

describe("readme-art", () => {
  it("갈래가 붙은 이름은 24px, regular, 짧은 것을 먼저 고른다", () => {
    const bodies = {
      "home-20-filled": "",
      "home-24-filled": "",
      "home-24-regular": "",
      homepage: "",
    };
    expect(findBody(bodies, "home")).toBe("home-24-regular");
    expect(findBody({ star: "", "star-off": "" }, "star")).toBe("star");
    expect(findBody({ house: "" }, "home")).toBeUndefined();
  });

  it("그림 안의 id와 참조에 앞붙임을 단다", () => {
    expect(scopeIds('<mask id="m"/><g mask="url(#m)"><use href="#m"/></g>', "g1-")).toBe(
      '<mask id="g1-m"/><g mask="url(#g1-m)"><use href="#g1-m"/></g>',
    );
  });

  it("괄호 속 설명은 아랫줄의 아이콘 수 옆으로 내린다", () => {
    const art = setsArt([{ title: "Circle Flags (국기)", count: 445, glyphs: [] }], "light", {
      sets: 29,
      icons: 57000,
    });
    expect(art).toContain(">Circle Flags</text>");
    expect(art).toContain(">445 · 국기</text>");
  });

  it("아이콘 수를 만·천으로 읽는다", () => {
    expect(koreanCount(57000)).toBe("5만 7천");
    expect(koreanCount(4000)).toBe("4천");
    expect(koreanCount(30000)).toBe("3만");
  });

  it("줄을 두 단에 나눠 그리고, 테마마다 먹과 종이를 뒤집는다", () => {
    const rows = ["A", "B", "C"].map((title) => ({
      title,
      count: 1200,
      glyphs: [{ viewBox: "0 0 24 24", body: '<path d="M0 0h24v24H0z"/>' }],
    }));
    const light = setsArt(rows, "light", { sets: 29, icons: 57000 });
    const dark = setsArt(rows, "dark", { sets: 29, icons: 57000 });
    expect(light).toContain('viewBox="0 0 880 156"');
    expect(light).toContain("29 sets · 57,000+ icons");
    expect(light).toContain("세트 29개 · 아이콘 5만 7천여 개");
    expect(light.match(/<svg x=/g)).toHaveLength(3);
    expect(light).toContain('<rect width="880" height="156" fill="#fafafa"/>');
    expect(dark).toContain('<rect width="880" height="156" fill="#101010"/>');
  });
});
