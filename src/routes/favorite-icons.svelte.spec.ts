import { afterEach, describe, expect, it } from "vite-plus/test";
import { FavoriteIcons, favoritesLimit } from "./favorite-icons.svelte.js";
import { colorLimit, RecentColors } from "./recent-colors.svelte.js";

afterEach(() => {
  localStorage.removeItem("munui.favorites");
  localStorage.removeItem("munui.colors");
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
