// 찾기 탭의 "AI로 그리기": 격자 맨 앞의 칸, 결과가 없을 때의 큰 칸, 칸이 하나씩 들어오는 판, 한도 소진 표시를 본다.
import { createRawSnippet, type ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import {
  defaultValues,
  iconSets,
  type IconCatalog,
  type IconSetDefinition,
} from "#lib/entities/icon-set/index.js";
import "../app.css";
import type { AiCell } from "./ai-maker.svelte.js";
import AiSketchPanel from "./AiSketchPanel.view.svelte";
import AiSketchTile from "./AiSketchTile.view.svelte";
import IconPicker from "./IconPicker.view.svelte";

document.documentElement.dataset.theme = "meok";

const quota = (left: number) => ({ left, limit: 40, costs: { set: 8, sketch: 4, redraw: 1 } });
const glyph =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>';
const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(glyph)}`;

describe("AiSketchTile", () => {
  it("격자 칸은 작게, 결과가 없을 때는 검색어와 쓰는 장수, 남은 장수를 크게 보이고 누르면 그린다", async () => {
    const onDraw = vi.fn();
    const small = await render(AiSketchTile, {
      query: "고양이",
      big: false,
      quota: quota(36),
      cost: 4,
      count: 4,
      enabled: true,
      onDraw,
    });
    await page.getByRole("button", { name: "AI로 그리기: ‘고양이’" }).click();
    expect(onDraw).toHaveBeenCalledOnce();
    await small.unmount();

    await render(AiSketchTile, {
      query: "고양이",
      big: true,
      quota: quota(36),
      cost: 4,
      count: 4,
      enabled: true,
      onDraw,
    });
    await expect.element(page.getByText("4가지 안 · 4장 · 오늘 36장 남음")).toBeVisible();
  });

  it("오늘 몫이 모자라면 칸을 끄고 그렇다고 알린다", async () => {
    const onDraw = vi.fn();
    await render(AiSketchTile, {
      query: "고양이",
      big: true,
      quota: quota(2),
      cost: 4,
      count: 4,
      enabled: false,
      onDraw,
    });
    const tile = page.getByRole("button", { name: /AI로 그리기/ });
    await expect.element(tile).toBeDisabled();
    await expect
      .element(page.getByText("오늘 그릴 수 있는 그림을 다 썼습니다. 내일 다시 와 주세요."))
      .toBeVisible();
  });
});

type PanelProps = ComponentProps<typeof AiSketchPanel>;

function panel(change: Partial<PanelProps> = {}): PanelProps {
  return {
    query: "고양이",
    style: "glyph",
    drawnStyle: "glyph",
    cells: [],
    busy: false,
    error: null,
    quota: quota(36),
    cost: 4,
    canDraw: true,
    selected: null,
    cellUrl: () => svgUrl,
    onStyle: vi.fn(),
    onDraw: vi.fn(),
    onClose: vi.fn(),
    onSelect: vi.fn(),
    onPick: vi.fn(),
    ...change,
  };
}

describe("AiSketchPanel", () => {
  it("그릴 것을 정하는 동안은 칸 4개가 모두 준비 중이다", async () => {
    const waiting: AiCell[] = Array.from({ length: 4 }, () => ({ state: "waiting" }));
    await render(AiSketchPanel, panel({ cells: waiting, busy: true }));
    await expect.element(page.getByText("그릴 것을 정하는 중…")).toBeVisible();
    expect(page.getByRole("button", { name: /준비 중/ }).elements()).toHaveLength(4);
  });

  it("칸은 오는 대로 하나씩 그림이 되고, 그 전에는 그리는 중이다", async () => {
    const cells: AiCell[] = [
      { state: "drawing" },
      { state: "drawing" },
      { state: "drawing" },
      { state: "drawing" },
    ];
    const p = panel({ cells, busy: true });
    const view = await render(AiSketchPanel, p);
    await expect.element(page.getByText("그리는 중… 0/4")).toBeVisible();
    expect(view.container.querySelectorAll("img")).toHaveLength(0);

    cells[2] = { state: "ready", svg: glyph, png: null };
    await view.rerender({ cells: [...cells] });
    await expect.element(page.getByText("그리는 중… 1/4")).toBeVisible();
    expect(view.container.querySelectorAll("li")[2].querySelector("img")).not.toBeNull();
    expect(view.container.querySelectorAll("img")).toHaveLength(1);
    expect(page.getByRole("button", { name: /그리는 중$/ }).elements()).toHaveLength(3);

    // 그리는 중인 칸은 고르지 않고, 다 된 칸은 고르고 두 번 누르면 넣는다.
    await page.getByRole("button", { name: "고양이 · 1안 · 그리는 중" }).click({ force: true });
    expect(p.onSelect).not.toHaveBeenCalled();
    await page.getByRole("button", { name: "고양이 · 3안" }).click();
    expect(p.onSelect).toHaveBeenCalledWith(2);
    await page.getByRole("button", { name: "고양이 · 3안" }).dblClick();
    expect(p.onPick).toHaveBeenCalledWith(2);
  });

  it("다 그리면 다시 그리기 단추를 두고, 갈래를 바꾸면 그 갈래로 그리기가 된다", async () => {
    const ready: AiCell[] = Array.from({ length: 4 }, () => ({
      state: "ready",
      svg: glyph,
      png: null,
    }));
    const p = panel({ cells: ready });
    const view = await render(AiSketchPanel, p);
    await expect
      .element(page.getByText("누르면 고르고, 두 번 누르면 바로 넣습니다."))
      .toBeVisible();
    await page.getByRole("button", { name: "다시 그리기 · 4장" }).click();
    expect(p.onDraw).toHaveBeenCalledOnce();
    await page.getByRole("radio", { name: "컬러" }).click();
    expect(p.onStyle).toHaveBeenCalledWith("color");
    await view.rerender({ style: "color" });
    await expect.element(page.getByRole("button", { name: "컬러로 그리기 · 4장" })).toBeVisible();
    await page.getByRole("button", { name: "AI 안 닫기" }).click();
    expect(p.onClose).toHaveBeenCalledOnce();
  });

  it("오늘 몫을 다 쓰면 다시 그리기를 끄고, 거절된 까닭을 보인다", async () => {
    await render(
      AiSketchPanel,
      panel({
        quota: quota(0),
        canDraw: false,
        error: "오늘 남은 그림은 0장이라 4장을 그릴 수 없습니다(하루 40장). 내일 다시 와 주세요.",
      }),
    );
    await expect.element(page.getByRole("alert")).toBeVisible();
    expect(page.getByRole("alert").element().textContent).toContain("0장이라 4장");
    await expect
      .element(page.getByRole("button", { name: "단색으로 그리기 · 4장" }))
      .toBeDisabled();
    await expect.element(page.getByText("오늘 그림 0/40장 남음")).toBeVisible();
  });
});

describe("찾기 격자의 AI 칸", () => {
  const set: IconSetDefinition = { ...iconSets[0], svgUrl: () => svgUrl };
  const catalog: IconCatalog = {
    set: set.id,
    source: "fixture",
    icons: [
      { name: "cat", tags: ["고양이"], category: "", popularity: 10 },
      { name: "dog", tags: [], category: "", popularity: 5 },
    ],
  };
  const aiTile = createRawSnippet((big: () => boolean) => ({
    render: () => `<button type="button">${big() ? "큰 AI 칸" : "작은 AI 칸"}</button>`,
  }));
  type Props = ComponentProps<typeof IconPicker>;
  const props = (change: Partial<Props>): Props => ({
    sets: [set],
    set,
    catalog,
    failure: null,
    query: "",
    values: defaultValues(set),
    look: { color: "#1f1f1f", background: "none", backgroundColor: "#ffffff" },
    selected: null,
    limit: 60,
    columns: 4,
    preview: null,
    canInsert: true,
    busy: false,
    error: null,
    copied: false,
    onSetChange: vi.fn(),
    onQuery: vi.fn(),
    onOption: vi.fn(),
    onLook: vi.fn(),
    onSelect: vi.fn(),
    onPick: vi.fn(),
    onMore: vi.fn(),
    onColumns: vi.fn(),
    onInsert: vi.fn(),
    onCopy: vi.fn(),
    onRetry: vi.fn(),
    aiTile,
    ...change,
  });

  it("검색어가 없으면 AI 칸을 두지 않는다", async () => {
    await render(IconPicker, props({}));
    expect(page.getByText(/AI 칸/).elements()).toHaveLength(0);
  });

  it("검색 결과가 있으면 격자 맨 앞에 작은 AI 칸을 둔다", async () => {
    await render(IconPicker, props({ query: "cat" }));
    const cells = page.getByRole("list").getByRole("listitem");
    await expect.element(cells.first()).toHaveTextContent("작은 AI 칸");
    expect(cells.elements()).toHaveLength(2);
  });

  it("맞는 아이콘이 없으면 빈 화면 대신 큰 AI 칸을 둔다", async () => {
    await render(IconPicker, props({ query: "우주선" }));
    await expect.element(page.getByText(/에 맞는 아이콘이 없습니다/)).toBeVisible();
    await expect.element(page.getByRole("button", { name: "큰 AI 칸" })).toBeVisible();
  });

  it("AI 그림을 골랐으면 넣기 판이 그 이름을 보인다", async () => {
    await render(
      IconPicker,
      props({ query: "cat", aiPicked: { name: "고양이", fixedColor: true } }),
    );
    await expect.element(page.getByRole("button", { name: "PNG 복사" })).toBeVisible();
    await expect.element(page.getByText("원래 색을 그대로 씁니다")).toBeVisible();
  });
});
