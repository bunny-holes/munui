import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import { flagName } from "#lib/entities/flag/index.js";
import "../app.css";
import Flags from "./Flags.view.svelte";

type Props = ComponentProps<typeof Flags>;

function props(change: Partial<Props> = {}): Props {
  return {
    groups: [
      { key: "popular", codes: ["kr", "us", "jp"] },
      { key: "asia", codes: ["kr", "jp"] },
    ],
    nameOf: (code: string) => flagName(code, "ko"),
    query: "",
    region: null,
    look: { shape: "circle", outline: true, size: 48 },
    picked: [],
    preview: null,
    canInsert: true,
    outside: false,
    busy: false,
    error: null,
    copied: false,
    onQuery: vi.fn(),
    onRegion: vi.fn(),
    onLook: vi.fn(),
    onChoose: vi.fn(),
    onPick: vi.fn(),
    onClear: vi.fn(),
    onInsert: vi.fn(),
    onCopy: vi.fn(),
    onCopyImage: vi.fn(),
    ...change,
  };
}

describe("Flags.view", () => {
  it("묶음마다 이름이 보이고, 누르면 고르고 Ctrl을 누른 채면 더한다", async () => {
    const p = props();
    await render(Flags, p);
    await expect.element(page.getByRole("region", { name: "아시아" })).toBeVisible();
    const popular = page.getByRole("region", { name: "자주 쓰는 국기" });
    await popular.getByRole("button", { name: "일본" }).click();
    expect(p.onChoose).toHaveBeenLastCalledWith("jp", false);
    await popular.getByRole("button", { name: "미국" }).click({ modifiers: ["Control"] });
    expect(p.onChoose).toHaveBeenLastCalledWith("us", true);
  });

  it("화살표로 옮기고 Enter로 바로 넣는다", async () => {
    const p = props();
    await render(Flags, p);
    const popular = page.getByRole("region", { name: "자주 쓰는 국기" });
    (popular.getByRole("button", { name: "대한민국" }).element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowRight}{Enter}");
    expect(p.onPick).toHaveBeenCalledWith("us");
  });

  it("모양과 대륙, 테두리를 고른다", async () => {
    const p = props();
    await render(Flags, p);
    await page.getByRole("radio", { name: "사각형 (4:3)" }).click();
    expect(p.onLook).toHaveBeenLastCalledWith({ shape: "rect" });
    await page.getByRole("combobox", { name: "대륙" }).selectOptions("europe");
    expect(p.onRegion).toHaveBeenLastCalledWith("europe");
    await page.getByRole("button", { name: /옅은 테두리/ }).click();
    expect(p.onLook).toHaveBeenLastCalledWith({ outline: false });
  });

  it("여러 개 고르면 넣기 단추에 수가 보이고, PowerPoint 밖이면 그림 복사가 선다", async () => {
    const p = props({ picked: ["kr", "jp"] });
    await render(Flags, p);
    await page.getByRole("button", { name: "슬라이드에 2개 넣기" }).click();
    expect(p.onInsert).toHaveBeenCalledOnce();
    const q = props({ picked: ["kr"], canInsert: false, outside: true });
    await render(Flags, q);
    await page.getByRole("button", { name: "그림 복사 (PNG)" }).click();
    expect(q.onCopyImage).toHaveBeenCalledOnce();
  });

  it("맞는 국기가 없으면 그렇다고 알린다", async () => {
    await render(Flags, props({ query: "zzz", groups: [{ key: "found", codes: [] }] }));
    await expect.element(page.getByText(/맞는 국기가 없습니다/)).toBeVisible();
  });
});
