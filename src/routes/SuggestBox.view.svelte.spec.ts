import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import type { MySuggestion } from "#lib/entities/suggestion/index.js";
import "../app.css";
import { contrastTable, formatTable, layoutTree, platform } from "./text-snapshot.js";

// 작업창 문서와 같은 테마.
document.documentElement.dataset.theme = "meok";
// 작업창처럼 옅은 색온도의 먹과 강조색을 쓴다(pane/+page.svelte의 data-pane).
document.body.dataset.pane = "";
import SuggestBox from "./SuggestBox.view.svelte";

type Props = ComponentProps<typeof SuggestBox>;

// 날짜가 시간대 때문에 하루 밀리지 않게 한낮(UTC 03시 = 한국 12시)으로 둔다.
const items: MySuggestion[] = [
  {
    id: 4,
    body: "회사 템플릿 색으로 바로 넣고 싶습니다.",
    name: null,
    createdAt: "2026-12-16T03:00:00Z",
    answer: null,
    answeredAt: null,
    visibility: "private",
  },
  {
    id: 2,
    body: "PNG로도 넣고 싶어요.",
    name: null,
    createdAt: "2026-12-14T03:00:00Z",
    answer: "다음 판에 더하겠습니다.",
    answeredAt: "2026-12-15T03:00:00Z",
    visibility: "public",
  },
];

function props(change: Partial<Props> = {}): Props {
  return {
    items,
    loading: false,
    failure: null,
    sending: false,
    error: null,
    sent: null,
    onSend: vi.fn(async () => true),
    onEdit: vi.fn(),
    onRetry: vi.fn(),
    ...change,
  };
}

describe("SuggestBox.view", () => {
  it("비공개가 기본이고, 보내면 내용을 비운다", async () => {
    const p = props();
    await render(SuggestBox, p);
    await expect.element(page.getByRole("radio", { name: "비공개" })).toBeChecked();
    await userEvent.fill(page.getByRole("textbox", { name: "건의 내용" }), "흰색 아이콘도");
    await page.getByRole("button", { name: "보내기" }).click();
    expect(p.onSend).toHaveBeenCalledWith({
      body: "흰색 아이콘도",
      name: "",
      visibility: "private",
    });
    await expect.element(page.getByRole("textbox", { name: "건의 내용" })).toHaveValue("");
  });

  it("내 건의는 비공개도 보이고, 답이 있으면 답을, 없으면 기다린다고 보인다", async () => {
    await render(SuggestBox, props());
    const [mine, answered] = page.getByRole("listitem").elements();
    expect(mine.textContent).toMatch(/비공개\s*·/);
    expect(mine.textContent).toContain("답을 기다리는 중");
    expect(answered.textContent).toMatch(/공개\s*·/);
    expect(answered.textContent).toContain("다음 판에 더하겠습니다.");
  });

  it("받지 못하면 까닭과 다시 받기를 보인다", async () => {
    const p = props({ items: null, failure: "내 건의를 받지 못했습니다. (500)" });
    await render(SuggestBox, p);
    await page.getByRole("button", { name: "다시 받기" }).click();
    expect(p.onRetry).toHaveBeenCalled();
  });

  it("배치와 색 대비 (320×720, 라이트)", async () => {
    await page.viewport(320, 720);
    const { container } = await render(SuggestBox, props({ sent: "private" }));
    await expect(
      layoutTree(container, { LI: "listitem", FIELDSET: "radiogroup" }),
    ).toMatchFileSnapshot(`__snapshots__/SuggestBox.layout.${platform}.txt`);
    const rows = contrastTable(container);
    await expect(formatTable(rows)).toMatchFileSnapshot("__snapshots__/SuggestBox.contrast.md");
    expect(rows.filter((row) => !row.disabled && row.ratio < 4.5)).toEqual([]);
  });
});
