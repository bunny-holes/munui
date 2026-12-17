import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import type { Suggestion } from "#lib/entities/suggestion/index.js";
import "../../app.css";
import { contrastTable, formatTable, layoutTree, platform } from "../text-snapshot.js";

// 건의 페이지 문서(app.html)와 같은 테마.
document.documentElement.dataset.theme = "meok";
import Suggestions from "./Suggestions.view.svelte";

type Props = ComponentProps<typeof Suggestions>;

// 날짜가 시간대 때문에 하루 밀리지 않게 한낮(UTC 03시 = 한국 12시)으로 둔다.
const items: Suggestion[] = [
  {
    id: 3,
    body: "아이콘을 PNG로도 넣고 싶습니다.\n발표 파일을 오래된 PowerPoint에서도 열어야 해서요.",
    name: "디자인팀",
    createdAt: "2026-12-15T03:00:00Z",
    answer: "PNG 넣기를 다음 판에 더하겠습니다.",
    answeredAt: "2026-12-16T03:00:00Z",
  },
  {
    id: 1,
    body: "검색을 한국어로도 하고 싶어요.",
    name: null,
    createdAt: "2026-12-14T03:00:00Z",
    answer: null,
    answeredAt: null,
  },
];

function props(change: Partial<Props> = {}): Props {
  return {
    items,
    next: null,
    loading: false,
    failure: null,
    sending: false,
    error: null,
    sent: null,
    onSend: vi.fn(async () => true),
    onEdit: vi.fn(),
    onMore: vi.fn(),
    onRetry: vi.fn(),
    ...change,
  };
}

afterEach(async () => {
  await page.viewport(320, 720);
});

describe("Suggestions.view", () => {
  it("적은 건의를 보내고, 보내면 내용만 비우고 이름과 공개 여부는 둔다", async () => {
    const p = props();
    await render(Suggestions, p);
    await userEvent.fill(page.getByRole("textbox", { name: "내용" }), "  흰색 아이콘도  ");
    await userEvent.fill(page.getByRole("textbox", { name: "이름" }), "기획팀");
    await page.getByRole("radio", { name: "비공개" }).click();
    await page.getByRole("button", { name: "보내기" }).click();

    expect(p.onSend).toHaveBeenCalledWith({
      body: "  흰색 아이콘도  ",
      name: "기획팀",
      visibility: "private",
    });
    await expect.element(page.getByRole("textbox", { name: "내용" })).toHaveValue("");
    await expect.element(page.getByRole("textbox", { name: "이름" })).toHaveValue("기획팀");
    await expect.element(page.getByRole("radio", { name: "비공개" })).toBeChecked();
  });

  it("처음에는 공개가 골라져 있고, 내용이 비면 보내지 않는다", async () => {
    const p = props();
    await render(Suggestions, p);
    await expect.element(page.getByRole("radio", { name: "공개" })).toBeChecked();
    await page.getByRole("button", { name: "보내기" }).click();
    expect(p.onSend).not.toHaveBeenCalled();
  });

  it("보내지 못하면 내용을 그대로 두고 까닭을 알린다", async () => {
    const p = props({ onSend: vi.fn(async () => false) });
    const screen = await render(Suggestions, p);
    await userEvent.fill(page.getByRole("textbox", { name: "내용" }), "다크 모드");
    await page.getByRole("button", { name: "보내기" }).click();
    await expect.element(page.getByRole("textbox", { name: "내용" })).toHaveValue("다크 모드");
    await screen.rerender({ error: "잠시 뒤에 다시 보내 주세요." });
    await expect.element(page.getByText("잠시 뒤에 다시 보내 주세요.")).toBeVisible();
  });

  it("쓰기 시작하면 onEdit을 부르고, 보내는 동안 단추를 막는다", async () => {
    const p = props({ sending: true });
    await render(Suggestions, p);
    await userEvent.fill(page.getByRole("textbox", { name: "내용" }), "가");
    expect(p.onEdit).toHaveBeenCalled();
    await expect.element(page.getByRole("button", { name: "보내는 중" })).toBeDisabled();
  });

  it.each([
    ["public", "올렸습니다. 아래 목록 맨 위에 있습니다."],
    ["private", "받았습니다. 비공개라 운영자만 봅니다."],
  ] as const)("보낸 뒤 알림 (%s)", async (sent, message) => {
    await render(Suggestions, props({ sent }));
    await expect.element(page.getByText(message)).toBeVisible();
  });

  it("공개 건의는 내용, 이름(없으면 이름 없음), 날짜, 답을 보인다", async () => {
    await render(Suggestions, props());
    const list = page.getByRole("list");
    const rows = list.getByRole("listitem").elements();
    expect(rows.map((row) => row.textContent?.replace(/\s+/g, " ").trim())).toEqual([
      "아이콘을 PNG로도 넣고 싶습니다. 발표 파일을 오래된 PowerPoint에서도 열어야 해서요. 디자인팀 · 2026. 12. 15. 답 · 2026. 12. 16. PNG 넣기를 다음 판에 더하겠습니다.",
      "검색을 한국어로도 하고 싶어요. 이름 없음 · 2026. 12. 14.",
    ]);
    expect(rows[0].querySelector("time")?.getAttribute("datetime")).toBe("2026-12-15T03:00:00Z");
  });

  it("받는 중, 빈 목록, 실패와 다시 받기, 더 보기", async () => {
    const p = props({ items: null, loading: true });
    const screen = await render(Suggestions, p);
    await expect.element(page.getByText("건의를 받는 중입니다.")).toBeVisible();

    await screen.rerender({ items: [], loading: false });
    await expect.element(page.getByText("아직 공개 건의가 없습니다.")).toBeVisible();

    await screen.rerender({ items: null, failure: "건의 목록을 받지 못했습니다. (500)" });
    await expect
      .element(page.getByRole("alert"))
      .toMatchTextContent(/^건의 목록을 받지 못했습니다\. \(500\)/);
    await page.getByRole("button", { name: "다시 받기" }).click();
    expect(p.onRetry).toHaveBeenCalled();

    await screen.rerender({ items, failure: null, next: 1 });
    await page.getByRole("button", { name: "더 보기" }).click();
    expect(p.onMore).toHaveBeenCalled();
  });

  it("건의 글자 수 한도를 칸에 건다", async () => {
    await render(Suggestions, props());
    await expect
      .element(page.getByRole("textbox", { name: "내용" }))
      .toHaveAttribute("maxlength", "2000");
    await expect
      .element(page.getByRole("textbox", { name: "이름" }))
      .toHaveAttribute("maxlength", "40");
  });

  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    it(`배치와 색 대비 (${width}×${height}, 라이트)`, async () => {
      await page.viewport(width, height);
      const { container } = await render(Suggestions, props({ next: 1, sent: "public" }));
      await expect.element(page.getByRole("heading", { level: 1, name: "건의하기" })).toBeVisible();
      window.scrollTo(0, 0);
      await expect(
        layoutTree(container, { LI: "listitem", FIELDSET: "radiogroup" }),
      ).toMatchFileSnapshot(`../__snapshots__/Suggestions.layout.${width}.${platform}.txt`);
      const rows = contrastTable(container);
      await expect(formatTable(rows)).toMatchFileSnapshot(
        `../__snapshots__/Suggestions.contrast.${width}.md`,
      );
      expect(rows.filter((row) => !row.disabled && row.ratio < 4.5)).toEqual([]);
    });
  }
});
