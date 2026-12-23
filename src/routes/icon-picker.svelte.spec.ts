import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { defaultValues, iconSets } from "#lib/entities/icon-set/index.js";
import { allSets, favoriteSets, IconPickerState, pageSize } from "./icon-picker.svelte.js";

const svg = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';

afterEach(() => {
  vi.unstubAllGlobals();
  // 세트를 고르면 저장소에 남아 다음 시험의 첫 세트가 바뀐다.
  localStorage.removeItem("munui.set");
  localStorage.removeItem("munui.size");
  localStorage.removeItem("munui.flag.shape");
  localStorage.removeItem("munui.flag.outline");
});

describe("IconPickerState", () => {
  it("첫 세트와 그 기본값으로 시작한다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    expect(picker.set.id).toBe(iconSets[0].id);
    expect(picker.values).toEqual(defaultValues(iconSets[0]));
    expect(picker.svgUrl).toBeNull();
  });

  it("세트를 디자인 값과 함께 고르면 기본값 위에 얹고, 같은 세트면 값만 바꾼다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.chooseSet("tabler", { style: "filled" });
    expect(picker.set.id).toBe("tabler");
    expect(picker.values).toEqual({ style: "filled" });
    picker.select("home");
    picker.chooseSet("tabler", { style: "outline" });
    expect(picker.values).toEqual({ style: "outline" });
    expect(picker.selected).toBe("home");
  });

  it("전체 세트에서는 고른 칸(`세트/아이콘`)의 세트와 그 기본값을 따르고, 세트를 고르면 세트 하나로 돌아온다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.chooseSet(allSets);
    expect(picker.scope).toBe("all");
    picker.select("tabler/home");
    expect(picker.set.id).toBe("tabler");
    expect(picker.values).toEqual({ style: "outline" });
    expect(picker.svgUrl).toContain("data:image/svg+xml");
    picker.chooseSet("lucide");
    expect(picker.scope).toBe("set");
    expect(picker.set.id).toBe("lucide");
    expect(picker.selected).toBeNull();
  });

  it("세트를 보다가 맨 앞에 끼운 국기를 고르면 국기 값을 따르고, 돌아오면 세트 값이 그대로다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.setOption("weight", 700);
    picker.select("flags/kr");
    expect(picker.home.id).toBe("material-symbols");
    expect(picker.homeValues.weight).toBe(700);
    expect(picker.svgUrl).toBe("sets/flags/circle/kr.svg");
    picker.setOption("style", "rect");
    picker.setOption("outline", false);
    picker.select("home");
    expect(picker.values.weight).toBe(700);
    expect(picker.values.style).toBe("outlined");
    // 국기 모양은 다음 국기와 다음 작업창에도 남는다.
    picker.select("flags/jp");
    expect(picker.svgUrl).toBe("sets/flags/rect-plain/jp.svg");
    picker.clear();
    expect(picker.values.weight).toBe(700);
    const next = new IconPickerState(iconSets, defaultValues);
    next.chooseSet("flags");
    expect(next.values).toEqual({ style: "rect", outline: false });
  });

  it("기록의 아이콘을 그때 값으로 다시 고른다. 전체 세트에서는 전체 세트에 머문다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.restore("tabler", "star", { style: "filled" });
    expect(picker.scope).toBe("set");
    expect(picker.set.id).toBe("tabler");
    expect(picker.selected).toBe("star");
    expect(picker.values).toEqual({ style: "filled" });
    picker.chooseSet(allSets);
    picker.restore("tabler", "home", { style: "filled" });
    expect(picker.scope).toBe("all");
    expect(picker.selected).toBe("tabler/home");
    expect(picker.picked).toEqual({ setId: "tabler", name: "home" });
    expect(picker.values).toEqual({ style: "filled" });
  });

  it("검색어를 바꾸면 격자 길이를 처음으로 돌린다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.more();
    picker.more();
    expect(picker.limit).toBe(pageSize * 3);
    picker.search("home");
    expect(picker.query).toBe("home");
    expect(picker.limit).toBe(pageSize);
  });

  it("세트 값을 바꾸면 고른 아이콘의 주소도 바뀐다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.select("home");
    expect(picker.svgUrl).toContain("/home/default/48px.svg");
    picker.setOption("fill", true);
    expect(picker.svgUrl).toContain("/home/fill1/48px.svg");
  });

  it("고른 칸 수를 다음에 열 때도 쓰고, 모르는 값이나 막힌 저장소면 4칸이다", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
    const picker = new IconPickerState(iconSets, defaultValues);
    expect(picker.columns).toBe(4);
    picker.setColumns(2);
    expect(new IconPickerState(iconSets, defaultValues).columns).toBe(2);
    store.set("munui.columns", "5");
    expect(new IconPickerState(iconSets, defaultValues).columns).toBe(4);

    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
    const other = new IconPickerState(iconSets, defaultValues);
    other.setColumns(3);
    expect(other.columns).toBe(3);
  });

  it("고른 아이콘에 모양을 입혀 만들고, 받지 못하면 null이다", async () => {
    const fetch = vi.fn(async (url: string) =>
      url.includes("/broken/")
        ? new Response("", { status: 404 })
        : new Response(svg, { status: 200 }),
    );
    vi.stubGlobal("fetch", fetch);
    const picker = new IconPickerState(iconSets, defaultValues);
    expect(await picker.composed()).toBeNull();

    picker.select("home");
    picker.setLook({ color: "#ff0000" });
    const composed = await picker.composed();
    expect(composed).toContain('width="48"');
    expect(composed).toContain('fill="#ff0000"');

    picker.select("broken");
    expect(await picker.composed()).toBeNull();
  });

  it("즐겨찾기는 전체 세트처럼 `세트/아이콘` 칸을 고르고, 다음에 열 때도 즐겨찾기로 시작한다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.chooseSet(favoriteSets);
    expect(picker.scope).toBe("favorites");
    picker.select("tabler/home");
    expect(picker.picked).toEqual({ setId: "tabler", name: "home" });
    picker.restore("lucide", "star", { stroke: 1 });
    expect(picker.scope).toBe("favorites");
    expect(picker.selected).toBe("lucide/star");
    expect(picker.values).toEqual({ stroke: 1 });
    expect(new IconPickerState(iconSets, defaultValues).scope).toBe("favorites");
    picker.chooseSet("tabler");
    expect(picker.scope).toBe("set");
    expect(picker.selected).toBeNull();
  });

  it("여러 개 고르면 고른 차례대로 넣을 칸이 되고, 하나만 고르거나 세트를 바꾸면 푼다", () => {
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.mark(["home", "search", "add"], "add");
    expect(picker.selected).toBe("add");
    expect(picker.pickedAll.map((icon) => icon.name)).toEqual(["home", "search", "add"]);
    picker.select("menu");
    expect(picker.marked).toEqual([]);
    expect(picker.pickedAll).toEqual([{ setId: iconSets[0].id, name: "menu" }]);
    picker.mark(["home"], "home");
    expect(picker.marked).toEqual([]);
    expect(picker.selected).toBe("home");
    picker.mark(["home", "add"], "home");
    picker.chooseSet("tabler");
    expect(picker.marked).toEqual([]);
    picker.mark(["home", "add"], "home");
    picker.clear();
    expect(picker.selected).toBeNull();
    expect(picker.pickedAll).toEqual([]);
  });

  it("넣는 크기를 고르면 그 크기로 만들고, 다음에 열 때도 쓴다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(svg, { status: 200 })),
    );
    const picker = new IconPickerState(iconSets, defaultValues);
    expect(picker.look.size).toBe(48);
    picker.setLook({ size: 96 });
    picker.select("home");
    expect(await picker.composed()).toContain('width="96"');
    expect(new IconPickerState(iconSets, defaultValues).look.size).toBe(96);
    localStorage.setItem("munui.size", "50");
    expect(new IconPickerState(iconSets, defaultValues).look.size).toBe(48);
  });

  it("여러 개 넣을 때 칸마다 같은 모양으로 만들고, 다른 세트의 칸은 그 세트 값으로 그린다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.includes("broken") ? new Response("", { status: 404 }) : new Response(svg),
      ),
    );
    const picker = new IconPickerState(iconSets, defaultValues);
    picker.chooseSet(allSets);
    picker.setLook({ size: 24, color: "#ff0000" });
    const material = iconSets[0].id;
    picker.mark([`${material}/home`, "lucide/house", `${material}/broken`], `${material}/home`);
    const made = await picker.composedAll((setId) =>
      setId === "lucide" ? { stroke: 1 } : undefined,
    );
    expect(made.map((icon) => icon.name)).toEqual(["home", "house", "broken"]);
    expect(made[0].svg).toContain('width="24"');
    expect(made[1].svg).toContain('fill="#ff0000"');
    expect(made[1].values).toMatchObject({ stroke: 1 });
    expect(made[2].svg).toBeNull();
  });
});
