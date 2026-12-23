import { createRawSnippet, type ComponentProps } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import {
  defaultValues,
  iconSets,
  type IconCatalog,
  type IconEntry,
  type IconSetDefinition,
} from "#lib/entities/icon-set/index.js";
import "../app.css";
import { contrastTable, formatTable, layoutTree, platform } from "./text-snapshot.js";

// 작업창 문서(app.html)와 같은 테마.
document.documentElement.dataset.theme = "meok";
// 작업창처럼 옅은 색온도의 먹과 강조색을 쓴다(pane/+page.svelte의 data-pane).
document.body.dataset.pane = "";
import IconPicker from "./IconPicker.view.svelte";

// 미리보기 주소가 바깥으로 나가지 않게, 세트는 진짜 정의에 SVG 주소만 data URL로 바꾼다.
const square =
  "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M4%204h16v16H4z%22%2F%3E%3C%2Fsvg%3E";
const set: IconSetDefinition = { ...iconSets[0], svgUrl: () => square };

const icon = (name: string, popularity: number, tags: string[] = []): IconEntry => ({
  name,
  tags,
  category: "",
  popularity,
});

const catalog: IconCatalog = {
  set: set.id,
  source: "fixture",
  icons: [
    icon("home", 90, ["house"]),
    icon("search", 80, ["find"]),
    icon("settings", 70),
    icon("favorite", 60, ["heart"]),
    icon("delete", 50, ["trash"]),
    icon("add", 40, ["plus"]),
    icon("close", 30),
    icon("menu", 20),
  ],
};

type Props = ComponentProps<typeof IconPicker>;

function props(change: Partial<Props> = {}): Props {
  return {
    sets: [set],
    set,
    catalog,
    failure: null,
    query: "",
    values: defaultValues(set),
    look: { color: "#1f1f1f", background: "none", backgroundColor: "#ffffff" },
    selected: null,
    limit: 6,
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
    ...change,
  };
}

/** 접힌 설정(스타일, 채움, 넣는 크기)을 펼친다. */
async function openSettings(): Promise<void> {
  await page.getByRole("button", { name: "설정 · 스타일, 넣는 크기" }).click();
}

// ---- 시험 ----

beforeEach(() => {
  // 설정을 펼친 채 두면 저장소에 남아 다음 시험도 펼쳐진 채 시작한다.
  localStorage.removeItem("munui.more");
});

describe("IconPicker.view", () => {
  it("목록을 받는 중에는 격자 자리에 안내를 둔다", async () => {
    await render(IconPicker, props({ catalog: undefined }));
    await expect.element(page.getByText("아이콘 목록을 받는 중입니다.")).toBeVisible();
    expect(page.getByRole("list").elements()).toHaveLength(0);
  });

  it("받지 못하면 까닭과 다시 받기를 보이고, 누르면 onRetry를 부른다", async () => {
    const p = props({ catalog: undefined, failure: "Error: 404" });
    await render(IconPicker, p);
    await expect.element(page.getByRole("alert")).toBeVisible();
    await expect.element(page.getByText("Error: 404")).toBeVisible();
    await page.getByRole("button", { name: "다시 받기" }).click();
    expect(p.onRetry).toHaveBeenCalledOnce();
  });

  it("맞는 아이콘이 없으면 그렇다고 알린다", async () => {
    await render(IconPicker, props({ query: "zzz" }));
    await expect.element(page.getByText(/에 맞는 아이콘이 없습니다/)).toBeVisible();
    await render(IconPicker, props({ query: "zzz", searchIndex: {} }));
    await expect
      .element(page.getByText("다른 세트에도 없습니다. 영어나 비슷한 말로 찾아 보세요."))
      .toBeVisible();
  });

  it("검색어로 거르고, 한도까지만 보이고, 격자 끝에 닿으면 저절로 onMore를 부른다", async () => {
    const p = props();
    await render(IconPicker, p);
    expect(page.getByRole("list").getByRole("button").elements()).toHaveLength(6);
    // 더 보기 단추는 없고, 격자 끝이 보이면 저절로 onMore를 부른다.
    expect(page.getByRole("button", { name: /더 보기/ }).elements()).toHaveLength(0);
    await expect.poll(() => vi.mocked(p.onMore).mock.calls.length).toBeGreaterThan(0);
  });

  it("다 보였으면 더 받지 않는다", async () => {
    const p = props({ limit: 60 });
    await render(IconPicker, p);
    expect(page.getByRole("list").getByRole("button").elements()).toHaveLength(8);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(p.onMore).not.toHaveBeenCalled();
  });

  it("검색어를 치면 onQuery, 아이콘을 누르면 onSelect, 값을 바꾸면 onOption을 부른다", async () => {
    const p = props();
    await render(IconPicker, p);
    await page.getByRole("searchbox").fill("heart");
    // 입력이 멈춘 뒤 한 번만 찾는다(디바운스).
    await expect.poll(() => vi.mocked(p.onQuery).mock.calls.at(-1)?.[0]).toBe("heart");
    expect(vi.mocked(p.onQuery).mock.calls.length).toBe(1);
    await page.getByRole("button", { name: "search" }).click();
    expect(p.onSelect).toHaveBeenCalledWith("search");
    await openSettings();
    await page.getByRole("combobox", { name: "스타일" }).selectOptions("rounded");
    expect(p.onOption).toHaveBeenCalledWith("style", "rounded");
    await page.getByRole("checkbox", { name: "채움" }).click();
    expect(p.onOption).toHaveBeenCalledWith("fill", true);
    await page.getByRole("radio", { name: "원 배경" }).click();
    expect(p.onLook).toHaveBeenCalledWith({
      background: "circle",
      backgroundColor: "#1f1f1f",
      color: "#ffffff",
    });
  });

  it("칸 수를 고르면 onColumns를 부르고, 세 칸부터는 이름을 보인다", async () => {
    const p = props({ columns: 3 });
    await render(IconPicker, p);
    await expect.element(page.getByText("settings", { exact: true })).toBeVisible();
    await page.getByRole("radio", { name: "2칸" }).click();
    expect(p.onColumns).toHaveBeenCalledWith(2);
  });

  it("격자는 Tab이 한 칸에만 서고, 화살표로 칸을 옮긴다", async () => {
    const p = props({ selected: "search" });
    await render(IconPicker, p);
    const cells = page.getByRole("list").getByRole("button");
    expect(cells.elements().map((cell) => cell.tabIndex)).toEqual([-1, 0, -1, -1, -1, -1]);
    cells.nth(1).element().focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement?.getAttribute("title")).toBe("settings");
    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement?.getAttribute("title")).toBe("add");
    await userEvent.keyboard("{Home}");
    expect(document.activeElement?.getAttribute("title")).toBe("home");
    // Space는 고르고, Enter는 바로 넣는다.
    await userEvent.keyboard(" ");
    expect(p.onSelect).toHaveBeenLastCalledWith("home");
    await userEvent.keyboard("{Enter}");
    expect(p.onPick).toHaveBeenLastCalledWith("home");
  });

  it("Shift를 누른 채 누르면 이어서, Ctrl을 누른 채 누르면 하나씩 여러 개 고른다", async () => {
    const p = props({ selected: "search", onMark: vi.fn() });
    const view = await render(IconPicker, p);
    await page.getByRole("button", { name: "delete" }).click({ modifiers: ["Shift"] });
    expect(p.onMark).toHaveBeenLastCalledWith(
      ["search", "settings", "favorite", "delete"],
      "delete",
    );
    await view.rerender({
      selected: "delete",
      marked: ["search", "settings", "favorite", "delete"],
    });
    expect(page.getByRole("button", { pressed: true }).elements()).toHaveLength(4);
    await page.getByRole("button", { name: "settings" }).click({ modifiers: ["ControlOrMeta"] });
    expect(p.onMark).toHaveBeenLastCalledWith(["search", "favorite", "delete"], "delete");
    // 키보드: Shift+화살표로 이어 고른다.
    await view.rerender({ selected: "home", marked: [] });
    page.getByRole("button", { name: "home" }).element().focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(p.onMark).toHaveBeenLastCalledWith(["home", "search"], "search");
  });

  it("여러 개 고르면 넣기 단추와 이름 칸에 고른 수를 적는다", async () => {
    await render(
      IconPicker,
      props({ selected: "home", preview: square, marked: ["home", "search", "add"] }),
    );
    await expect.element(page.getByRole("button", { name: "슬라이드에 3개 넣기" })).toBeEnabled();
    await expect
      .element(page.getByRole("region", { name: "넣기" }).getByText("3", { exact: true }).first())
      .toBeVisible();
  });

  it('"/"는 검색 칸으로 가고, Ctrl+C는 복사하고, Esc는 고른 것을 푼다', async () => {
    const p = props({ selected: "home", preview: square, onClear: vi.fn() });
    await render(IconPicker, p);
    page.getByRole("button", { name: "home" }).element().focus();
    await userEvent.keyboard("/");
    expect(document.activeElement).toBe(page.getByRole("searchbox").element());
    // 검색 칸에서는 글자로 친다.
    await userEvent.keyboard("/");
    await expect.element(page.getByRole("searchbox")).toHaveValue("/");
    page.getByRole("button", { name: "home" }).element().focus();
    await userEvent.keyboard("{Control>}c{/Control}");
    expect(p.onCopy).toHaveBeenCalledOnce();
    await userEvent.keyboard("{Escape}");
    expect(p.onClear).toHaveBeenCalledOnce();
  });

  it("고른 아이콘에 별을 켜고 끄며, 즐겨찾기 칸은 격자에 작은 별이 선다", async () => {
    const p = props({
      selected: "home",
      preview: square,
      favorites: [{ setId: set.id, name: "home", values: {} }],
      onStar: vi.fn(),
    });
    const view = await render(IconPicker, p);
    const star = page.getByRole("button", { name: "즐겨찾기에서 빼기" });
    await expect.element(star).toHaveAttribute("aria-pressed", "true");
    await star.click();
    expect(p.onStar).toHaveBeenCalledOnce();
    expect(
      page.getByRole("button", { name: "home" }).element().querySelectorAll("svg"),
    ).toHaveLength(1);
    expect(
      page.getByRole("button", { name: "search" }).element().querySelectorAll("svg"),
    ).toHaveLength(0);
    await view.rerender({ selected: "search", favorites: [] });
    await expect
      .element(page.getByRole("button", { name: "즐겨찾기에 넣기" }))
      .toHaveAttribute("aria-pressed", "false");
  });

  it("세트 고르기 맨 위의 즐겨찾기로 별을 누른 아이콘만 보고, 없으면 별 하나와 한 줄만 둔다", async () => {
    const tabler: IconSetDefinition = { ...set, id: "tabler", title: "Tabler Icons" };
    const favorites = [
      { setId: "tabler", name: "star", values: {} },
      { setId: set.id, name: "home", values: {} },
    ];
    const p = props({ sets: [set, tabler], favorites, onStar: vi.fn(), columns: 3 });
    const view = await render(IconPicker, p);
    await page.getByRole("button", { name: "아이콘 세트: Material Symbols" }).click();
    const dialog = page.getByRole("dialog", { name: "세트 고르기" });
    await dialog.getByRole("button", { name: /즐겨찾기/ }).click();
    expect(p.onSetChange).toHaveBeenCalledWith("@favorites", {});

    await view.rerender({ scope: "favorites" });
    await expect
      .element(page.getByRole("button", { name: "아이콘 세트: 즐겨찾기" }))
      .toHaveTextContent("즐겨찾기 (2개)");
    await expect.element(page.getByText("Tabler Icons · star")).toBeVisible();
    await view.rerender({ query: "home" });
    expect(page.getByText("Tabler Icons · star").elements()).toHaveLength(0);
    await page.getByRole("button", { name: "Material Symbols · home" }).click();
    expect(p.onSelect).toHaveBeenCalledWith(`${set.id}/home`);

    await view.rerender({ favorites: [], query: "" });
    await expect.element(page.getByText("별을 누른 아이콘이 여기에 모입니다.")).toBeVisible();
  });

  it("최근 쓴 색 견본과 넣는 크기는 접힌 설정에서 고른다", async () => {
    const p = props({ selected: "home", preview: square, recentColors: ["#ff0000", "#1f1f1f"] });
    await render(IconPicker, p);
    expect(page.getByRole("radiogroup", { name: "넣는 크기" }).elements()).toHaveLength(0);
    await openSettings();
    const swatches = page.getByRole("group", { name: "최근 쓴 색" });
    await expect
      .element(swatches.getByRole("button", { name: "#1F1F1F" }))
      .toHaveAttribute("aria-pressed", "true");
    await swatches.getByRole("button", { name: "#FF0000" }).click();
    expect(p.onLook).toHaveBeenCalledWith({ color: "#ff0000" });
    // 스포이드는 브라우저가 화면에서 색 따기를 지원할 때만 선다.
    expect(page.getByRole("button", { name: "화면에서 색 따기" }).elements()).toHaveLength(
      "EyeDropper" in window ? 1 : 0,
    );

    const size = page.getByRole("radiogroup", { name: "넣는 크기" });
    const now = size.getByRole("radio", { name: "M · 48pt" });
    await expect.element(now).toBeChecked();
    (now.element() as HTMLInputElement).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(p.onLook).toHaveBeenLastCalledWith({ size: 72 });
  });

  it("아이콘을 두 번 누르면 onPick을 부른다", async () => {
    const p = props();
    await render(IconPicker, p);
    await page.getByRole("button", { name: "home" }).dblClick();
    expect(p.onPick).toHaveBeenCalledWith("home");
  });

  it("아무것도 고르지 않았으면 미리보기 자리는 안내 없이 비고 넣기와 복사는 꺼져 있다", async () => {
    await render(IconPicker, props());
    const panel = page.getByRole("region", { name: "넣기" });
    expect(panel.element().querySelector(".keyline")?.textContent?.trim()).toBe("");
    await expect.element(page.getByRole("button", { name: "슬라이드에 넣기" })).toBeDisabled();
    await expect.element(page.getByRole("button", { name: "SVG 복사" })).toBeDisabled();
  });

  it("제 색을 쓰는 세트는 색 설정 대신 그렇다고 적고, 고른 칸은 색을 뒤집지 않는다", async () => {
    const logos: IconSetDefinition = { ...set, id: "logos", kind: "logo", fixedColor: true };
    await render(IconPicker, props({ sets: [set, logos], set: logos, selected: "home" }));
    await expect.element(page.getByRole("img", { name: "원래 색을 그대로 씁니다" })).toBeVisible();
    expect(page.getByLabelText("색", { exact: true }).elements()).toHaveLength(0);
    const chosen = page.getByRole("button", { name: "home", pressed: true });
    expect(chosen.element().querySelector("img")?.className).not.toContain("invert");
  });

  it("전체 세트에서는 모든 세트에서 찾아 칸에 세트를 함께 적고, 검색어가 없으면 세트를 섞어 둘러보게 한다", async () => {
    const tabler: IconSetDefinition = { ...set, id: "tabler", title: "Tabler Icons" };
    const searchIndex = {
      [set.id]: [["home", ["집"], [], 10] as [string, string[], string[], number]],
      tabler: [["home", ["집"], [], 5] as [string, string[], string[], number]],
    };
    const p = props({ sets: [set, tabler], scope: "all", searchIndex, columns: 3, query: "" });
    const view = await render(IconPicker, p);
    // 검색어가 없어도 세트마다 자주 쓰는 아이콘을 섞어 보인다.
    await expect.element(page.getByText("Tabler Icons · 집 · home")).toBeVisible();
    await view.rerender({ query: "집" });
    await expect.element(page.getByText("Material Symbols · 집 · home")).toBeVisible();
    await expect.element(page.getByText("Tabler Icons · 집 · home")).toBeVisible();
    await page.getByRole("button", { name: "Tabler Icons · 집 · home" }).click();
    expect(p.onSelect).toHaveBeenCalledWith("tabler/home");
  });

  it("지금 세트에 맞는 아이콘이 없으면 찾기 목록을 청하고, 다른 세트에 있는 수를 보여 그 세트로 옮긴다", async () => {
    const other: IconSetDefinition = { ...set, id: "tabler", title: "Tabler Icons" };
    const p = props({ sets: [set, other], query: "zzz", onNeedIndex: vi.fn() });
    const view = await render(IconPicker, p);
    await expect.element(page.getByText("다른 세트에서 찾는 중…")).toBeVisible();
    expect(p.onNeedIndex).toHaveBeenCalled();
    await view.rerender({
      searchIndex: {
        tabler: [
          ["zzz-a", [], [], 0],
          ["zzz-b", [], [], 0],
        ],
      },
    });
    await page.getByRole("button", { name: /Tabler Icons/ }).click();
    expect(p.onSetChange).toHaveBeenCalledWith("tabler");
    await expect.element(page.getByText("2개 보기")).toBeVisible();
  });

  it("나라 이름을 치면 국기가 맨 앞에 서고, 고르면 배경 대신 국기 모양을 고른다", async () => {
    const flags = iconSets.find((item) => item.id === "flags")!;
    const p = props({ sets: [set, flags], query: "home", guests: ["flags/kr"] });
    const view = await render(IconPicker, p);
    const cells = page.getByRole("region", { name: "아이콘" }).getByRole("button");
    await expect.element(cells.first()).toHaveAttribute("title", "대한민국");
    await expect.element(page.getByRole("radiogroup", { name: "배경" })).toBeInTheDocument();
    await cells.first().click();
    expect(p.onSelect).toHaveBeenCalledWith("flags/kr");
    await view.rerender({
      home: set,
      set: flags,
      selected: "flags/kr",
      values: { style: "circle", outline: true },
    });
    await expect.element(page.getByRole("radiogroup", { name: "배경" })).not.toBeInTheDocument();
    await page.getByRole("radio", { name: "정사각형", exact: true }).click({ force: true });
    expect(p.onOption).toHaveBeenCalledWith("style", "square");
    await page.getByRole("button", { name: /옅은 테두리/ }).click();
    expect(p.onOption).toHaveBeenCalledWith("outline", false);
  });

  it("지금 세트에 조금만 맞으면 목록 끝에서 전체 세트로 간다", async () => {
    const p = props({ query: "home" });
    await render(IconPicker, p);
    await page.getByRole("button", { name: "전체 세트에서 보기" }).click();
    expect(p.onSetChange).toHaveBeenCalledWith("*");
  });

  it("세트 고르기는 디자인으로 거르고 세트마다 견본을 그 디자인으로 그리며, 고르면 그 디자인 값과 함께 알린다", async () => {
    const line: IconSetDefinition = {
      ...set,
      id: "lucide",
      title: "Lucide",
      looks: [{ look: "line", values: {} }],
    };
    const logo: IconSetDefinition = {
      ...set,
      id: "logos",
      title: "SVG Logos",
      kind: "logo",
      looks: [{ look: "brand", values: {} }],
    };
    const samples = {
      [set.id]: { count: 3949, names: ["home", "search"] },
      lucide: { count: 2184, names: ["house"] },
      logos: { count: 2093, names: ["google"] },
    };
    const p = props({ sets: [set, line, logo], samples, onSetsOpen: vi.fn() });
    await render(IconPicker, p);
    await page.getByRole("button", { name: "아이콘 세트: Material Symbols" }).click();
    expect(p.onSetsOpen).toHaveBeenCalled();
    const dialog = page.getByRole("dialog", { name: "세트 고르기" });
    await expect.element(dialog).toBeVisible();
    const listed = () =>
      [...dialog.getByRole("list", { name: "세트" }).element().querySelectorAll("button")].map(
        (button) => button.querySelector("span span")?.textContent,
      );
    expect(listed()).toEqual(["전체 세트", "Material Symbols", "Lucide", "SVG Logos"]);
    await expect.element(dialog.getByText(/3,949개/)).toBeVisible();

    // 디자인 거르기는 심볼이고 이름은 툴팁이다.
    await dialog.getByTitle("면", { exact: true }).click();
    expect(listed()).toEqual(["Material Symbols"]);
    await dialog.getByRole("button", { name: /Material Symbols/ }).click();
    expect(p.onSetChange).toHaveBeenCalledWith(set.id, expect.objectContaining({ fill: true }));
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it("고른 아이콘에서 바뀌지 않는 설정 값은 빼고, 남는 것이 없으면 설정을 통째로 뺀다", async () => {
    const quiet: IconCatalog = {
      ...catalog,
      icons: [
        { ...icon("search", 80), inert: { style: ["sharp"], fill: [true] } },
        { ...icon("add", 40), inert: { style: ["rounded", "sharp"] } },
        icon("delete", 50),
      ],
    };
    const labels = () =>
      [...page.getByRole("combobox", { name: "스타일" }).element().querySelectorAll("option")].map(
        (option) => option.textContent,
      );
    // Sharp를 골라 둔 채 search를 보면 Sharp는 빠지고 같은 모양인 Outlined로 보인다. 채움도 빠진다.
    const view = await render(
      IconPicker,
      props({
        catalog: quiet,
        selected: "search",
        values: { ...defaultValues(set), style: "sharp" },
      }),
    );
    await openSettings();
    expect(labels()).toEqual(["Outlined", "Rounded"]);
    await expect.element(page.getByRole("combobox", { name: "스타일" })).toHaveValue("outlined");
    expect(page.getByRole("checkbox", { name: "채움" }).elements()).toHaveLength(0);
    // add는 스타일이 모두 같아 스타일 설정이 없다. 채움은 있다.
    await view.rerender({ selected: "add" });
    expect(page.getByRole("combobox", { name: "스타일" }).elements()).toHaveLength(0);
    expect(page.getByRole("checkbox", { name: "채움" }).elements()).toHaveLength(1);
    // delete는 모두 바뀌니 다 보인다.
    await view.rerender({ selected: "delete" });
    expect(labels()).toEqual(["Outlined", "Rounded", "Sharp"]);
  });

  it("건의하기는 작업창 밖으로 나가지 않고 작업창 안 대화 상자로 열린다", async () => {
    const suggest = createRawSnippet(() => ({ render: () => "<p>건의 폼</p>" }));
    await render(IconPicker, props({ suggest }));
    expect(page.getByText("건의 폼").elements()).toHaveLength(0);
    await page.getByRole("button", { name: "도움말" }).click();
    await page.getByRole("button", { name: /^건의하기/ }).click();
    const dialog = page.getByRole("dialog", { name: "건의하기" });
    await expect.element(dialog).toBeVisible();
    await expect.element(page.getByRole("dialog", { name: "도움말" })).not.toBeInTheDocument();
    await expect.element(dialog.getByText("건의 폼")).toBeVisible();
    expect(page.getByRole("link", { name: /건의/ }).elements()).toHaveLength(0);
    await dialog.getByRole("button", { name: "닫기" }).click();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(page.getByText("건의 폼").elements()).toHaveLength(0);
  });

  it("기록은 넣거나 복사한 아이콘을 세트와 함께 보이고, 누르면 다시 고르고 닫는다", async () => {
    const empty = await render(IconPicker, props());
    await page.getByRole("button", { name: "기록" }).click();
    const dialog = page.getByRole("dialog", { name: "기록" });
    await expect.element(dialog.getByText("넣거나 복사한 아이콘이 여기에 남습니다.")).toBeVisible();
    await dialog.getByRole("button", { name: "닫기" }).click();
    await empty.unmount();

    const tabler: IconSetDefinition = { ...set, id: "tabler", title: "Tabler Icons" };
    const recent = [{ setId: "tabler", name: "star", values: { style: "filled" } }];
    const p = props({ sets: [set, tabler], recent, onRestore: vi.fn(), onClearRecent: vi.fn() });
    await render(IconPicker, p);
    await page.getByRole("button", { name: "기록" }).click();
    await dialog.getByRole("button", { name: "지우기" }).click();
    expect(p.onClearRecent).toHaveBeenCalled();
    await dialog.getByRole("button", { name: "Tabler Icons · star" }).click();
    expect(p.onRestore).toHaveBeenCalledWith(recent[0]);
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it("도움말은 뒤를 덮는 대화 상자이고, X로 닫는다", async () => {
    const { container } = await render(IconPicker, props());
    await page.getByRole("button", { name: "도움말" }).click();
    const dialog = page.getByRole("dialog", { name: "도움말" });
    await expect.element(dialog).toBeVisible();
    const element = container.querySelector("dialog")!;
    expect(element.matches(":modal")).toBe(true);
    await expect.element(dialog.getByText("두 번 누르기")).toBeVisible();
    await expect
      .element(dialog.getByRole("button", { name: /^건의하기/ }))
      .toHaveTextContent("건의하기 가입 없이, 비공개도 됩니다");
    // 아이콘 출처와 라이선스도 도움말에 있다.
    await expect.element(dialog.getByRole("link", { name: "Apache-2.0" })).toBeVisible();
    // 사용자가 쓰는 판을 알려 줄 수 있게 버전도 있다.
    await expect.element(dialog.getByText("버전", { exact: true })).toBeVisible();

    await dialog.getByRole("button", { name: "닫기" }).click();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(element.open).toBe(false);
  });

  it("굵기는 넣기 판의 셀렉트 슬라이더다: 단계 이름을 보이고 읽으며, 화살표로 한 단계씩 옮긴다", async () => {
    const p = props({
      selected: "home",
      preview: square,
      values: { ...defaultValues(set), weight: 300 },
    });
    await render(IconPicker, p);
    const slider = page.getByRole("slider", { name: "굵기" });
    await expect.element(slider).toHaveAttribute("aria-valuetext", "300 Light");
    await expect.element(slider).toHaveValue("2");
    await expect.element(page.getByText("300 Light")).toBeVisible();
    (slider.element() as HTMLInputElement).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(p.onOption).toHaveBeenLastCalledWith("weight", 400);
    await userEvent.keyboard("{End}");
    expect(p.onOption).toHaveBeenLastCalledWith("weight", 700);
  });

  it("크기, 광학 크기, 그레이드는 없고 미리보기 아래 설정에는 스타일과 채움만 남는다", async () => {
    await render(IconPicker, props({ selected: "home", preview: square }));
    await openSettings();
    expect(page.getByRole("combobox", { name: /크기/ }).elements()).toHaveLength(0);
    expect(
      page
        .getByRole("region", { name: "넣기" })
        .getByRole("combobox")
        .elements()
        .map(
          (el) =>
            el.getAttribute("aria-label") ??
            el.closest("label")?.textContent?.trim().split(/\s/)[0],
        ),
    ).toEqual(["스타일"]);
    expect(page.getByRole("checkbox").elements()).toHaveLength(1);
    expect(page.getByText("그레이드").elements()).toHaveLength(0);
    expect(page.getByRole("slider", { name: "굵기" }).elements()).toHaveLength(1);
    const select = page.getByRole("combobox", { name: "스타일" }).element();
    expect(getComputedStyle(select).appearance).toBe("base-select");
  });

  it("배경은 설정을 펼치지 않아도 미리보기 아래 한 줄에 보인다", async () => {
    const look = {
      color: "#1f1f1f",
      background: "circle",
      backgroundColor: "#ffffff",
    } as const;
    await render(IconPicker, props({ look }));
    await expect
      .element(page.getByRole("button", { name: "설정 · 스타일, 넣는 크기" }))
      .toHaveAttribute("aria-expanded", "false");
    const radios = page.getByRole("radio", { name: /배경/ }).elements();
    expect(radios).toHaveLength(4);
    expect(new Set(radios.map((radio) => radio.getBoundingClientRect().y)).size).toBe(1);
    await expect.element(page.getByRole("radio", { name: "원 배경" })).toBeChecked();
    // 넣기 판 안, 미리보기보다 아래다.
    const panel = page.getByRole("region", { name: "넣기" }).element();
    expect(panel.contains(radios[0])).toBe(true);
    const preview = panel.querySelector(".keyline")!.getBoundingClientRect();
    expect(radios[0].getBoundingClientRect().y).toBeGreaterThan(preview.y);
  });

  it.each([2, 3, 4] as const)("%i칸이면 격자가 너비를 꽉 채운다", async (columns) => {
    await render(IconPicker, props({ columns }));
    const cells = page.getByRole("list").getByRole("button").elements();
    const row = cells.slice(0, columns).map((cell) => cell.getBoundingClientRect());
    expect(new Set(row.map((box) => box.y)).size).toBe(1);
    expect(row[0].left).toBe(0);
    expect(Math.round(row[columns - 1].right)).toBe(320);
  });

  it("작업창을 넓히면 칸이 커지지 않고 칸 수가 늘며, 넣기 판은 격자 옆에 선다", async () => {
    await page.viewport(1200, 700);
    try {
      await render(IconPicker, props({ columns: 4 }));
      const list = page.getByRole("list").element() as HTMLElement;
      await expect
        .poll(() => getComputedStyle(list).gridTemplateColumns.split(" ").length)
        .toBeGreaterThanOrEqual(8);
      const panel = page.getByRole("region", { name: "넣기" }).element().getBoundingClientRect();
      expect(panel.left).toBeGreaterThanOrEqual(list.getBoundingClientRect().right - 2);
      expect(Math.round(panel.width)).toBe(320);
    } finally {
      await page.viewport(320, 720);
    }
  });

  it("작업창이 낮거나 좁아도 가로로 넘치지 않고 넣기 단추가 화면 안에 있다", async () => {
    await page.viewport(200, 400);
    try {
      const { container } = await render(IconPicker, props({ selected: "home", preview: square }));
      const root = container.firstElementChild as HTMLElement;
      root.style.height = "400px";
      expect(root.scrollWidth).toBeLessThanOrEqual(200);
      const insert = page.getByRole("button", { name: "슬라이드에 넣기" }).element();
      expect(insert.getBoundingClientRect().bottom).toBeLessThanOrEqual(400);
      expect(root.querySelector("main")!.clientHeight).toBeGreaterThanOrEqual(110);
    } finally {
      await page.viewport(320, 720);
    }
  });

  it("PowerPoint 밖이면 넣기를 막고 복사만 되게 한다", async () => {
    const p = props({ selected: "home", preview: square, canInsert: false });
    await render(IconPicker, p);
    const insert = page.getByRole("button", { name: "슬라이드에 넣기" });
    await expect.element(insert).toBeDisabled();
    // 까닭은 넣기 단추의 툴팁에 둔다.
    await expect
      .element(insert)
      .toHaveAttribute("title", "PowerPoint 밖에서는 복사만 할 수 있습니다.");
    await page.getByRole("button", { name: "SVG 복사" }).click();
    expect(p.onCopy).toHaveBeenCalledOnce();
  });

  it("넣기는 글로, 복사는 아이콘으로 보이고, 성공은 글로 알리지 않는다", async () => {
    await render(IconPicker, props({ selected: "home", preview: square }));
    await expect
      .element(page.getByRole("button", { name: "슬라이드에 넣기" }))
      .toHaveTextContent("넣기");
    await expect.element(page.getByRole("button", { name: "SVG 복사" })).toHaveTextContent("");
    await expect.element(page.getByText("PowerPoint 밖에서는")).not.toBeInTheDocument();
  });

  it("복사하면 복사 단추가 체크로 바뀌고 화면 읽기에만 알린다", async () => {
    await render(IconPicker, props({ selected: "home", preview: square, copied: true }));
    await expect.element(page.getByRole("status")).toHaveTextContent("복사됨");
    await expect.element(page.getByRole("status")).toHaveClass("sr-only");
  });

  it("실패는 경고로 보인다", async () => {
    await render(
      IconPicker,
      props({ selected: "home", preview: square, error: "넣지 못했습니다: x" }),
    );
    await expect.element(page.getByRole("alert")).toHaveTextContent("넣지 못했습니다: x");
  });

  it("고른 아이콘을 넣는다", async () => {
    const p = props({ selected: "home", preview: square });
    await render(IconPicker, p);
    await page.getByRole("button", { name: "슬라이드에 넣기" }).click();
    expect(p.onInsert).toHaveBeenCalledOnce();
  });

  it("배치와 색 대비 (320×720, 라이트)", async () => {
    const { container } = await render(
      IconPicker,
      props({
        selected: "search",
        preview: square,
      }),
    );
    await expect.element(page.getByRole("button", { name: "search" })).toBeVisible();

    const open = contrastTable(container);
    await page.getByRole("button", { name: "도움말" }).click();
    const help = contrastTable(container.querySelector("dialog")!);
    await page.getByRole("dialog").getByRole("button", { name: "닫기" }).click();

    await expect(layoutTree(container)).toMatchFileSnapshot(
      `__snapshots__/IconPicker.layout.${platform}.txt`,
    );

    const rows = [...open, ...help];
    await expect(formatTable(rows)).toMatchFileSnapshot("__snapshots__/IconPicker.contrast.md");
    const failing = rows.filter((row) => !row.disabled && row.ratio < 4.5);
    expect(failing).toEqual([]);
  });
});
