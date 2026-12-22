import { afterEach, describe, expect, it } from "vite-plus/test";
import {
  colorLimit,
  FavoriteIcons,
  favoritesLimit,
  RecentColors,
  RecentIcons,
  recentLimit,
} from "./saved-lists.svelte.js";

afterEach(() => localStorage.clear());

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

describe("FavoriteIcons", () => {
  it("별을 누르면 새것부터 모이고, 다시 누르면 빠지며, 다음에 열 때도 남는다", () => {
    const favorites = new FavoriteIcons();
    expect(favorites.toggle({ setId: "tabler", name: "home", values: { style: "filled" } })).toBe(
      true,
    );
    favorites.toggle({ setId: "lucide", name: "star", values: {} });
    expect(favorites.items.map((item) => item.name)).toEqual(["star", "home"]);
    expect(favorites.has("tabler", "home")).toBe(true);
    expect(favorites.find("tabler", "home")?.values).toEqual({ style: "filled" });
    expect(new FavoriteIcons().items).toHaveLength(2);
    expect(favorites.toggle({ setId: "tabler", name: "home", values: {} })).toBe(false);
    expect(favorites.has("tabler", "home")).toBe(false);
    expect(new FavoriteIcons().items.map((item) => item.name)).toEqual(["star"]);
  });

  it("한도를 넘으면 오래된 것부터 빠지고, 깨진 저장 값은 버린다", () => {
    const favorites = new FavoriteIcons();
    for (let n = 0; n <= favoritesLimit; n += 1)
      favorites.toggle({ setId: "tabler", name: `icon-${n}`, values: {} });
    expect(favorites.items).toHaveLength(favoritesLimit);
    expect(favorites.has("tabler", "icon-0")).toBe(false);
    localStorage.setItem("munui.favorites", '[{"setId":1},"x"]');
    expect(new FavoriteIcons().items).toEqual([]);
  });
});

describe("RecentColors", () => {
  it("쓴 색을 새것부터 8개까지 남기고, 같은 색은 앞으로 옮기며, #rrggbb가 아니면 버린다", () => {
    const colors = new RecentColors();
    colors.add("#FF0000");
    colors.add("#00ff00");
    colors.add("#ff0000");
    colors.add("red");
    expect(colors.items).toEqual(["#ff0000", "#00ff00"]);
    for (let n = 0; n < 10; n += 1) colors.add(`#0000${String(n).padStart(2, "0")}`);
    expect(colors.items).toHaveLength(colorLimit);
    expect(colors.items[0]).toBe("#000009");
    expect(new RecentColors().items).toEqual(colors.items);
  });
});
