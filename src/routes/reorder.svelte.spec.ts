import { describe, expect, it, vi } from "vite-plus/test";
import { FavoriteIcons, FavoritePhotos } from "./saved-lists.svelte.js";
import { Reorder } from "./reorder.svelte.js";

describe("Reorder", () => {
  const setup = () => {
    const onMove = vi.fn();
    return { onMove, reorder: new Reorder(() => ({ keys: ["a", "b", "c"], onMove })) };
  };
  it("한 칸 앞뒤로 옮기고 끝에서는 그대로 둔다", () => {
    const { onMove, reorder } = setup();
    expect(reorder.nudge("a", 1)).toBe(1);
    expect(onMove).toHaveBeenLastCalledWith("a", "c");
    expect(reorder.nudge("b", 1)).toBe(2);
    expect(onMove).toHaveBeenLastCalledWith("b", null);
    expect(reorder.nudge("c", -1)).toBe(1);
    expect(onMove).toHaveBeenLastCalledWith("c", "b");
    expect(reorder.nudge("a", -1)).toBeNull();
    expect(onMove).toHaveBeenCalledTimes(3);
  });
  it("끌어다 놓은 칸의 앞이나 뒤로 옮긴다", () => {
    const { onMove, reorder } = setup();
    const at = (clientX: number) =>
      ({
        clientX,
        preventDefault: () => {},
        currentTarget: { getBoundingClientRect: () => ({ left: 0, width: 100 }) },
      }) as unknown as DragEvent;
    const drag = (from: string, to: string, x: number) => {
      reorder.cell(from).ondragstart?.(at(0));
      reorder.cell(to).ondragover?.(at(x));
      reorder.cell(to).ondrop?.(at(x));
    };
    drag("c", "a", 10);
    expect(onMove).toHaveBeenLastCalledWith("c", "a");
    drag("a", "b", 90);
    expect(onMove).toHaveBeenLastCalledWith("a", "c");
    drag("a", "c", 90);
    expect(onMove).toHaveBeenLastCalledWith("a", null);
    drag("b", "b", 90);
    expect(onMove).toHaveBeenCalledTimes(3);
  });
});

describe("즐겨찾기", () => {
  it("바꾼 순서가 다시 열어도 남는다", () => {
    localStorage.clear();
    const icons = new FavoriteIcons();
    for (const name of ["a", "b", "c"]) icons.toggle({ setId: "tabler", name, values: {} });
    const [c, b, a] = icons.items;
    icons.move(a, c);
    expect(new FavoriteIcons().items.map((item) => item.name)).toEqual(["a", "c", "b"]);
    icons.move(a, null);
    expect(icons.items.map((item) => item.name)).toEqual(["c", "b", "a"]);
    expect(icons.items[1]).toBe(b);
  });
  it("사진은 주소가 성한 것만 되살린다", () => {
    const photo = {
      source: "pixabay" as const,
      id: "1",
      title: "산",
      author: "작가",
      authorUrl: "",
      pageUrl: "",
      thumb: "https://a.test/1.jpg",
      preview: "/api/photos/thumb/pixabay/1",
      width: 4,
      height: 3,
    };
    localStorage.setItem(
      "munui.favoritePhotos",
      JSON.stringify([photo, { ...photo, id: "2", thumb: "javascript:alert(1)" }]),
    );
    const photos = new FavoritePhotos();
    expect(photos.items.map((item) => item.id)).toEqual(["1"]);
    photos.toggle(photo);
    expect(photos.items).toEqual([]);
  });
});
