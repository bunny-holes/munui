import { describe, expect, it, vi } from "vite-plus/test";
import type { Photo, PhotoPage, PhotoSearch } from "#lib/entities/photo/index.js";
import { PhotoFinder } from "./photo-finder.svelte.js";

const photo = (id: number): Photo => ({
  source: "pixabay",
  id: String(id),
  title: `사진 ${id}`,
  author: "작가",
  authorUrl: "https://pixabay.com/users/a-1/",
  pageUrl: "https://pixabay.com/1/",
  thumb: "data:,",
  preview: "data:,",
  width: 1600,
  height: 900,
});
const pageOf = (ids: number[], next: number | null = null): PhotoPage => ({
  items: ids.map(photo),
  next,
  roomy: true,
  sources: ["pixabay"],
  offered: ["unsplash", "pixabay"],
});

describe("PhotoFinder", () => {
  it("다음 쪽을 뒤에 붙이고 겹친 사진은 뺀다", async () => {
    const search = vi
      .fn<(search: PhotoSearch) => Promise<PhotoPage>>()
      .mockResolvedValueOnce(pageOf([1, 2], 2))
      .mockResolvedValueOnce(pageOf([2, 3]));
    const finder = new PhotoFinder(search);
    await finder.load();
    await finder.more();
    expect(finder.items?.map((item) => item.id)).toEqual(["1", "2", "3"]);
    expect(search.mock.calls[1][0].page).toBe(2);
    await finder.more();
    expect(search).toHaveBeenCalledTimes(2);
  });

  it("늦게 온 앞선 답은 버린다", async () => {
    const answers: ((page: PhotoPage) => void)[] = [];
    const finder = new PhotoFinder(() => new Promise((resolve) => answers.push(resolve)));
    finder.search("산");
    finder.search("바다");
    answers[1](pageOf([2]));
    await vi.waitFor(() => expect(finder.items).toHaveLength(1));
    answers[0](pageOf([1]));
    await Promise.resolve();
    expect(finder.items?.[0].id).toBe("2");
    expect(finder.busy).toBe(false);
  });

  it("고른 사진이 새 결과에 없으면 고르기를 푼다", async () => {
    const search = vi
      .fn<(search: PhotoSearch) => Promise<PhotoPage>>()
      .mockResolvedValueOnce(pageOf([1]))
      .mockResolvedValueOnce(pageOf([2]));
    const finder = new PhotoFinder(search);
    await finder.load();
    finder.select("pixabay/1");
    expect(finder.picked?.id).toBe("1");
    finder.setKind("illustration");
    await vi.waitFor(() => expect(finder.items?.[0].id).toBe("2"));
    expect(finder.selected).toBeNull();
  });

  it("갈래를 바꾸면 제공처를 전체로 되돌린다", async () => {
    const search = vi
      .fn<(search: PhotoSearch) => Promise<PhotoPage>>()
      .mockResolvedValue(pageOf([1]));
    const finder = new PhotoFinder(search);
    finder.setSource("pixabay");
    finder.setKind("texture");
    expect(search.mock.calls.map(([asked]) => asked.source)).toEqual(["pixabay", null]);
  });

  it("다음 쪽을 받지 못해도 보던 사진을 두고, 잠시 뒤 다시 받는다", async () => {
    vi.useFakeTimers();
    try {
      const search = vi
        .fn<(search: PhotoSearch) => Promise<PhotoPage>>()
        .mockResolvedValueOnce(pageOf([1], 2))
        .mockRejectedValueOnce(new Error("끊김"))
        .mockResolvedValueOnce(pageOf([2]));
      const finder = new PhotoFinder(search);
      await finder.load();
      const more = finder.more();
      expect(finder.renewing).toBe(false);
      await more;
      expect(finder.error).toBeNull();
      expect(finder.items).toHaveLength(1);
      await finder.more();
      expect(search).toHaveBeenCalledTimes(2);
      vi.advanceTimersByTime(5001);
      await finder.more();
      expect(finder.items).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("실패하면 까닭을 남기고 다시 받을 수 있다", async () => {
    const search = vi
      .fn<(search: PhotoSearch) => Promise<PhotoPage>>()
      .mockRejectedValueOnce(new Error("끊김"))
      .mockResolvedValueOnce(pageOf([1]));
    const finder = new PhotoFinder(search);
    await finder.load();
    expect(finder.error).toBe("끊김");
    await finder.load();
    expect(finder.error).toBeNull();
    expect(finder.items).toHaveLength(1);
  });
});
