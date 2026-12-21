import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import { defaultValues, iconSets, type IconSetDefinition } from "#lib/entities/icon-set/index.js";
import { locale, setLocale } from "#lib/shared/i18n/index.js";
import "../app.css";
import IconPicker from "./IconPicker.view.svelte";

const square =
  "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E";
const set: IconSetDefinition = { ...iconSets[0], svgUrl: () => square };

function picker() {
  return render(IconPicker, {
    sets: [set],
    set,
    catalog: { set: set.id, source: "fixture", icons: [] },
    failure: null,
    query: "",
    values: defaultValues(set),
    look: { color: "#1f1f1f", background: "none", backgroundColor: "#ffffff" },
    selected: null,
    limit: 6,
    columns: 4,
    preview: null,
    canInsert: false,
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
  });
}

afterEach(async () => {
  await setLocale("ko");
});

describe("화면 언어", () => {
  it("처음에는 한국어 원본이다", async () => {
    await picker();
    await expect.element(page.getByPlaceholder("아이콘 검색 (한글·영어)")).toBeVisible();
  });

  it("일본어로 바꾸면 작업창 글과 세트 설정 이름이 일본어가 되고 문서의 lang도 바뀐다", async () => {
    await setLocale("ja-JP");
    await picker();
    await expect.element(page.getByPlaceholder("アイコンを検索（日本語・英語）")).toBeVisible();
    await expect.element(page.getByRole("button", { name: "ヘルプ" })).toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "スライドに挿入" }))
      .toHaveAttribute("title", "PowerPoint の外ではコピーだけできます。");
    await expect.element(page.getByRole("slider", { name: "太さ" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("ja");
    expect(document.documentElement.dir).toBe("ltr");
  });

  it("화면 번역이 없는 언어는 화면을 영어로 보이고 검색어는 그 언어로 받는다", async () => {
    await setLocale("fr-FR");
    expect(locale.wanted).toBe("fr");
    expect(locale.language).toBe("en");
    await picker();
    await expect.element(page.getByPlaceholder("Search icons")).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Insert into slide" }))
      .toHaveAttribute("title", "Outside PowerPoint you can only copy.");
  });

  it("아랍어도 번역이 없으면 영어 화면이라 왼쪽에서 쓴다", async () => {
    await setLocale("ar-SA");
    expect(locale.wanted).toBe("ar");
    expect(document.documentElement.dir).toBe("ltr");
  });
});
