import { describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import type { ComponentProps } from "svelte";
import type { Photo } from "#lib/entities/photo/index.js";
import "../app.css";
import Photos from "./Photos.view.svelte";

const pixel = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const photo = (id: number): Photo => ({
  source: "pixabay",
  id: String(id),
  title: `바다 ${id}`,
  author: `작가 ${id}`,
  authorUrl: `https://pixabay.com/users/a-${id}/`,
  pageUrl: `https://pixabay.com/photos/${id}/`,
  thumb: pixel,
  preview: pixel,
  width: 1600,
  height: 900,
});

const props = (change: Partial<ComponentProps<typeof Photos>> = {}) =>
  ({
    query: "",
    kind: "photo",
    source: null,
    offered: ["unsplash", "pixabay"],
    items: [photo(1), photo(2), photo(3), photo(4), photo(5)],
    busy: false,
    failure: null,
    selected: null,
    scale: 50,
    canInsert: true,
    working: false,
    error: null,
    copied: false,
    onQuery: vi.fn(),
    onKind: vi.fn(),
    onSource: vi.fn(),
    onSelect: vi.fn(),
    onPick: vi.fn(),
    onMore: vi.fn(),
    onRetry: vi.fn(),
    onScale: vi.fn(),
    onInsert: vi.fn(),
    onCopy: vi.fn(),
    ...change,
  }) satisfies ComponentProps<typeof Photos>;

describe("Photos", () => {
  it("한 번 누르면 고르고 두 번 누르면 바로 넣는다", async () => {
    const p = props();
    await render(Photos, p);
    const first = page.getByRole("button", { name: "바다 1" });
    await first.click();
    expect(p.onSelect).toHaveBeenCalledWith("pixabay/1");
    await first.dblClick();
    expect(p.onPick).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }));
  });

  it("화살표로 옮기고 Enter로 넣는다", async () => {
    const p = props();
    await render(Photos, p);
    (page.getByRole("button", { name: "바다 1" }).element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(p.onPick).toHaveBeenCalledWith(expect.objectContaining({ id: "2" }));
    // 320px에서는 두 칸씩이라 아래는 두 칸 뒤다.
    (page.getByRole("button", { name: "바다 1" }).element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(p.onPick).toHaveBeenLastCalledWith(expect.objectContaining({ id: "3" }));
  });

  it("고른 사진에는 작가만 얹고, 작가와 출처 링크는 도움말에 둔다", async () => {
    await render(Photos, props({ selected: photo(2) }));
    await expect.element(page.getByText("작가 2").first()).toBeVisible();
    expect(page.getByRole("link").elements()).toHaveLength(0);
    await page.getByRole("button", { name: "도움말" }).click();
    await expect
      .element(page.getByRole("link", { name: "작가 2" }))
      .toHaveAttribute("href", "https://pixabay.com/users/a-2/");
    await page.getByRole("button", { name: "닫기" }).click();
    await expect.element(page.getByRole("button", { name: "슬라이드에 넣기" })).toBeEnabled();
  });

  it("고르지 않았거나 PowerPoint 밖이면 넣을 수 없다", async () => {
    const view = await render(Photos, props());
    await expect.element(page.getByRole("button", { name: "슬라이드에 넣기" })).toBeDisabled();
    await view.rerender(props({ selected: photo(1), canInsert: false }));
    await expect.element(page.getByRole("button", { name: "슬라이드에 넣기" })).toBeDisabled();
    await expect.element(page.getByRole("button", { name: "그림 복사" })).toBeEnabled();
  });

  it("고른 Unsplash 사진에는 작가와 Unsplash 링크를 얹는다", async () => {
    const taken: Photo = {
      ...photo(1),
      source: "unsplash",
      authorUrl: "https://unsplash.com/@a?utm_source=munui",
      pageUrl: "https://unsplash.com/photos/1?utm_source=munui",
    };
    await render(Photos, props({ items: [taken], selected: taken }));
    const list = page.getByRole("list", { name: "찾은 사진" });
    await expect
      .element(list.getByRole("link", { name: "작가 1" }))
      .toHaveAttribute("href", taken.authorUrl);
    await expect
      .element(list.getByRole("link", { name: "Unsplash" }))
      .toHaveAttribute("href", taken.pageUrl);
  });

  it("제공처는 모두 도움말에 링크로 밝힌다", async () => {
    await render(Photos, props({ offered: ["pixabay", "pexels"] }));
    await page.getByRole("button", { name: "도움말" }).click();
    await expect
      .element(page.getByRole("link", { name: "Pexels" }))
      .toHaveAttribute("href", "https://www.pexels.com/");
  });

  it("주제 심볼을 누르면 그 말로 찾고, 다시 누르면 처음으로 돌아간다", async () => {
    const p = props();
    const view = await render(Photos, p);
    await page.getByRole("button", { name: "회의" }).click();
    expect(p.onQuery).toHaveBeenLastCalledWith("회의");
    await view.rerender({ ...p, query: "회의" });
    await page.getByRole("button", { name: "회의" }).click();
    expect(p.onQuery).toHaveBeenLastCalledWith("");
  });

  it("넣는 크기를 심볼로 고른다", async () => {
    const p = props();
    await render(Photos, p);
    await expect.element(page.getByRole("radio", { name: "50%" })).toBeChecked();
    await page.getByRole("radio", { name: "100%" }).click();
    expect(p.onScale).toHaveBeenCalledWith(100);
  });

  it("제공처 하나만 고르거나 전체로 되돌린다", async () => {
    const p = props();
    const view = await render(Photos, p);
    const choice = page.getByRole("combobox", { name: "제공처" });
    await choice.selectOptions("Pixabay");
    expect(p.onSource).toHaveBeenLastCalledWith("pixabay");
    await view.rerender({ ...p, source: "pixabay" });
    await choice.selectOptions("모든 제공처");
    expect(p.onSource).toHaveBeenLastCalledWith(null);
  });

  it("열 화면이 차도록 다음 쪽을 미리 부르고, 앞선 그림은 기다리지 않고 받는다", async () => {
    const p = props();
    await render(Photos, p);
    await vi.waitFor(() => expect(p.onMore).toHaveBeenCalled());
    await vi.waitFor(() =>
      expect(
        [...document.querySelectorAll("main img")].map((image) => image.getAttribute("loading")),
      ).toEqual(Array(5).fill("eager")),
    );
  });

  it("찾지 못한 까닭과 다시 받기를 둔다", async () => {
    const p = props({ items: [], failure: "사진 제공처가 답하지 않습니다." });
    await render(Photos, p);
    await page.getByRole("button", { name: "다시 받기" }).click();
    expect(p.onRetry).toHaveBeenCalled();
  });
});
