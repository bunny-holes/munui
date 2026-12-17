import { afterEach, describe, expect, it } from "vite-plus/test";
import { RecentIcons, recentLimit } from "./recent-icons.svelte.js";

afterEach(() => localStorage.removeItem("munui.recent"));

describe("RecentIcons", () => {
  it("새것을 앞에 두고 같은 아이콘은 하나만 남긴다", () => {
    const recent = new RecentIcons();
    recent.add({ setId: "tabler", name: "home", values: {} });
    recent.add({ setId: "lucide", name: "home", values: {} });
    recent.add({ setId: "tabler", name: "home", values: { style: "filled" } });
    expect(recent.items.map((item) => `${item.setId}/${item.name}`)).toEqual([
      "tabler/home",
      "lucide/home",
    ]);
    expect(recent.items[0].values).toEqual({ style: "filled" });
  });

  it("저장소에 남아 다음 작업창에서도 보이고, 지우면 비운다", () => {
    new RecentIcons().add({ setId: "tabler", name: "star", values: {} });
    const next = new RecentIcons();
    expect(next.items).toHaveLength(1);
    next.clear();
    expect(new RecentIcons().items).toEqual([]);
  });

  it(`${recentLimit}개까지만 남긴다`, () => {
    const recent = new RecentIcons();
    for (let at = 0; at < recentLimit + 5; at++)
      recent.add({ setId: "tabler", name: `icon-${at}`, values: {} });
    expect(recent.items).toHaveLength(recentLimit);
    expect(recent.items[0].name).toBe(`icon-${recentLimit + 4}`);
  });

  it("망가진 저장 값은 버린다", () => {
    localStorage.setItem("munui.recent", "{oops");
    expect(new RecentIcons().items).toEqual([]);
  });
});
