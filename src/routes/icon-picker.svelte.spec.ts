import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { defaultValues, iconSets } from "#lib/entities/icon-set/index.js";
import { allSets, IconPickerState, pageSize } from "./icon-picker.svelte.js";

const svg = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';

afterEach(() => {
  vi.unstubAllGlobals();
  // 세트를 고르면 저장소에 남아 다음 시험의 첫 세트가 바뀐다.
  localStorage.removeItem("munui.set");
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
});
