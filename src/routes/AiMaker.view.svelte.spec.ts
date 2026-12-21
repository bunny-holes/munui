// 만들기 탭: 글 대신 심볼(갈래 토글, 만들기, 공유, 다시 그리기, 닫기), 처음 한 번만 보이는 개인정보 안내, 칸의 진행 심볼, 배치와 색 대비를 본다.
import type { ComponentProps } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import type { AiSet } from "#lib/entities/ai-set/index.js";
import "../app.css";
import type { AiCell } from "./ai-maker.svelte.js";
import AiMaker from "./AiMaker.view.svelte";
import { contrastTable, formatTable, layoutTree, platform } from "./text-snapshot.js";

document.documentElement.dataset.theme = "meok";
// 작업창처럼 옅은 색온도의 먹과 강조색을 쓴다(pane/+page.svelte의 data-pane).
document.body.dataset.pane = "";

const glyph =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>';
const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(glyph)}`;
const names = ["컵", "원두", "주전자", "빵", "케이크", "메뉴판", "영수증", "간판"];
const mine: AiSet = {
  id: "AbCdEf123456",
  topic: "커피 가게",
  style: "glyph",
  names,
  ready: Array(8).fill(true),
  versions: Array(8).fill(0),
  createdAt: "2026-12-21T00:00:00Z",
  mine: true,
};

type Props = ComponentProps<typeof AiMaker>;

function props(change: Partial<Props> = {}): Props {
  return {
    topic: "",
    style: "glyph",
    quota: { left: 36, limit: 40, costs: { set: 8, sketch: 4, redraw: 1 } },
    costs: { set: 8, sketch: 4, redraw: 1 },
    busy: null,
    error: null,
    saved: [],
    current: null,
    cells: [],
    selected: null,
    done: 0,
    canMake: true,
    reported: false,
    linkCopied: false,
    redrawing: null,
    canRedraw: false,
    cellUrl: () => svgUrl,
    look: { color: "#1f1f1f", background: "none", backgroundColor: "#ffffff" },
    preview: null,
    canInsert: false,
    insertBusy: false,
    insertError: null,
    copied: false,
    onTopic: vi.fn(),
    onStyle: vi.fn(),
    onMake: vi.fn(),
    onOpen: vi.fn(),
    onForget: vi.fn(),
    onAddShared: vi.fn(),
    onClose: vi.fn(),
    onSelect: vi.fn(),
    onPick: vi.fn(),
    onRetry: vi.fn(),
    onRedraw: vi.fn(),
    onReport: vi.fn(),
    onCopyLink: vi.fn(),
    onLook: vi.fn(),
    onInsert: vi.fn(),
    onCopy: vi.fn(),
    ...change,
  };
}

const ready = (): AiCell[] =>
  Array.from({ length: 8 }, () => ({ state: "ready", svg: glyph, png: null }));

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("만들기 폼", () => {
  it("제목 글 없이 주제 칸, 남은 장수 숫자, 갈래 심볼, 만들기 심볼을 둔다", async () => {
    const p = props({ topic: "커피 가게" });
    await render(AiMaker, p);
    expect(page.getByRole("heading").elements()).toHaveLength(0);
    expect(page.getByTitle("오늘 그림 36/40장 남음").element().textContent).toMatch(/36\/40/);
    // 갈래는 글 없는 심볼 토글이고 뜻은 툴팁에 있다.
    const color = page.getByRole("radio", { name: "컬러 PNG" });
    await expect.element(color.element().closest("label")!).toHaveTextContent("");
    await expect
      .element(color.element().closest("label")!)
      .toHaveAttribute("title", "컬러 PNG · 그린 색 그대로 넣습니다");
    await color.click();
    expect(p.onStyle).toHaveBeenCalledWith("color");
    // 만들기는 반짝이와 쓰는 장수(숫자)만 보인다.
    const make = page.getByRole("button", { name: "만들기 · 8장" });
    await expect.element(make).toHaveTextContent("8");
    await make.click();
    expect(p.onMake).toHaveBeenCalledOnce();
  });

  it("개인정보 안내는 처음 한 번만 글로 보이고, 그 뒤로는 정보 심볼의 툴팁과 링크다", async () => {
    const first = await render(AiMaker, props());
    await expect.element(page.getByText(/Cloudflare Workers AI로 보내/)).toBeVisible();
    const info = page.getByRole("link", { name: "개인정보처리방침" }).first();
    expect(info.element().getAttribute("title")).toMatch(/Cloudflare Workers AI로 보내/);
    await page.getByRole("button", { name: "닫기" }).click();
    await expect.element(page.getByText(/Cloudflare Workers AI로 보내/)).not.toBeInTheDocument();
    expect(localStorage.getItem("munui.aiNotice")).toBe("1");
    await first.unmount();

    await render(AiMaker, props());
    await expect.element(page.getByText(/Cloudflare Workers AI로 보내/)).not.toBeInTheDocument();
    expect(
      page.getByRole("link", { name: "개인정보처리방침" }).element().getAttribute("href"),
    ).toMatch(/privacy/);
  });

  it("내 AI 세트와 공유 주소 더하기는 심볼 단추다", async () => {
    const p = props({ saved: [{ id: "AbCdEf123456", topic: "커피 가게", style: "color" }] });
    await render(AiMaker, p);
    await expect.element(page.getByRole("region", { name: "내 AI 세트" })).toBeVisible();
    await page.getByRole("button", { name: "컬러 커피 가게" }).click();
    expect(p.onOpen).toHaveBeenCalledWith("AbCdEf123456");
    const forget = page.getByRole("button", { name: "커피 가게 목록에서 빼기" });
    await expect.element(forget).toHaveTextContent("");
    const add = page.getByRole("button", { name: "공유 주소로 더하기" });
    await expect.element(add).toBeDisabled();
    await page.getByRole("textbox", { name: "공유 주소" }).fill("https://munui.xiyo.dev/s/x");
    await expect.element(add).toHaveTextContent("");
    await add.click();
    expect(p.onAddShared).toHaveBeenCalledWith("https://munui.xiyo.dev/s/x");
  });
});

describe("연 세트", () => {
  it("칸의 진행은 글 대신 심볼이고, 상태는 툴팁과 화면 읽기에만 있다", async () => {
    const cells: AiCell[] = [
      { state: "ready", svg: glyph, png: null },
      { state: "drawing" },
      { state: "waiting" },
      ...Array.from({ length: 5 }, (): AiCell => ({ state: "waiting" })),
    ];
    const view = await render(AiMaker, props({ current: mine, cells, done: 1 }));
    await expect.element(page.getByRole("button", { name: "원두 · 그리는 중" })).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "원두 · 그리는 중" }))
      .toHaveTextContent("원두");
    expect(view.container.querySelector("ul")!.textContent).not.toContain("그리는 중");
    await expect.element(page.getByRole("status").first()).toHaveTextContent("그리는 중… 1/8");
    expect(page.getByRole("banner").element().textContent).toMatch(/1\/8/);
  });

  it("공유, 닫기, 다시 그리기, 이름 바꿔 다시 그리기는 심볼과 툴팁이다", async () => {
    const p = props({ current: mine, cells: ready(), done: 8, selected: 0, canRedraw: true });
    const view = await render(AiMaker, p);
    for (const name of ["세트 닫기", "공유 주소 복사"]) {
      const button = page.getByRole("button", { name, exact: true });
      await expect.element(button).toHaveTextContent("");
      await expect.element(button).toHaveAttribute("title", name);
    }
    const again = page.getByRole("button", { name: "다시 그리기 · 1장" });
    await expect.element(again).toHaveTextContent("1");
    await again.click();
    expect(p.onRedraw).toHaveBeenCalledWith(0, "컵");
    await page.getByRole("textbox", { name: "칸 이름" }).fill("머그");
    await page.getByRole("button", { name: "이름 바꿔 다시 그리기 · 1장" }).click();
    expect(p.onRedraw).toHaveBeenLastCalledWith(0, "머그");

    await view.rerender({ linkCopied: true });
    await page.getByRole("button", { name: "공유 주소 복사" }).click();
    expect(p.onCopyLink).toHaveBeenCalledOnce();
  });

  it("못 그린 칸은 경고 심볼과 까닭 글, 다시 그리기 심볼이다", async () => {
    const cells = ready();
    cells[3] = { state: "failed", error: "그리지 못했습니다." };
    const p = props({ current: mine, cells, done: 7 });
    await render(AiMaker, p);
    expect(page.getByRole("alert").element().textContent).toMatch(/1칸을 그리지 못했습니다\./);
    await page.getByRole("button", { name: "다시 그리기", exact: true }).click();
    expect(p.onRetry).toHaveBeenCalledOnce();
  });

  it("남의 세트는 신고 심볼이 대화 상자를 연다", async () => {
    await render(AiMaker, props({ current: { ...mine, mine: false }, cells: ready(), done: 8 }));
    const report = page.getByRole("button", { name: "신고" });
    await expect.element(report).toHaveTextContent("");
    await report.click();
    await expect.element(page.getByRole("dialog", { name: "세트 신고" })).toBeVisible();
  });
});

describe("배치와 색 대비", () => {
  it("폼과 연 세트 (320×720, 라이트)", async () => {
    const form = await render(
      AiMaker,
      props({
        topic: "커피 가게",
        saved: [{ id: "AbCdEf123456", topic: "커피 가게", style: "glyph" }],
      }),
    );
    await expect.element(page.getByRole("button", { name: "만들기 · 8장" })).toBeVisible();
    const formRows = contrastTable(form.container);
    const formLayout = layoutTree(form.container);
    await form.unmount();

    const cells = ready();
    cells[6] = { state: "drawing" };
    cells[7] = { state: "waiting" };
    const set = await render(
      AiMaker,
      props({ current: mine, cells, done: 6, selected: 0, canRedraw: true, preview: svgUrl }),
    );
    await expect.element(page.getByRole("button", { name: "다시 그리기 · 1장" })).toBeVisible();
    const setRows = contrastTable(set.container);

    await expect(`${formLayout}\n${layoutTree(set.container)}`).toMatchFileSnapshot(
      `__snapshots__/AiMaker.layout.${platform}.txt`,
    );
    const rows = [...formRows, ...setRows];
    await expect(formatTable(rows)).toMatchFileSnapshot("__snapshots__/AiMaker.contrast.md");
    const failing = rows.filter((row) => !row.disabled && row.ratio < 4.5);
    expect(failing).toEqual([]);
  });
});
