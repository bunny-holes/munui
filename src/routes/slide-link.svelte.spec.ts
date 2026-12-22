import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { readTag, SlideLink } from "./slide-link.svelte.js";

const tag = {
  setId: "tabler",
  name: "home",
  values: { style: "outline" },
  look: { color: "#112233", background: "none", backgroundColor: "#ffffff" },
};

/** 도형 몇 개가 놓인 슬라이드를 흉내 낸다. */
function fakePowerPoint(selected: string[], tagged: string[]) {
  const make = (id: string) => ({
    id,
    type: "Graphic",
    left: 10,
    top: 20,
    width: 48,
    height: 48,
    altTextDescription: "",
    delete: vi.fn(() =>
      shapes.splice(
        shapes.findIndex((shape) => shape.id === id),
        1,
      ),
    ),
    tags: {
      add: vi.fn(),
      getItemOrNullObject: () => ({
        load: () => {},
        isNullObject: !tagged.includes(id),
        value: JSON.stringify(tag),
      }),
    },
  });
  const shapes = ["a", "b"].map(make);
  const list = (items: unknown[]) => ({
    items,
    load: () => {},
    getItem: (id: string) => shapes.find((shape) => shape.id === id),
  });
  const context = {
    sync: async () => {},
    presentation: {
      getSelectedShapes: () => list(shapes.filter((shape) => selected.includes(shape.id))),
      getSelectedSlides: () => ({
        items: [],
        load: () => {},
        getItemAt: () => ({ shapes: list(shapes) }),
      }),
    },
  };
  vi.stubGlobal("PowerPoint", { run: async (work: (c: unknown) => unknown) => work(context) });
  vi.stubGlobal("Office", {
    EventType: { DocumentSelectionChanged: "selection" },
    context: {
      requirements: { isSetSupported: (_: string, version: string) => version !== "1.11" },
      document: { addHandlerAsync: vi.fn() },
    },
  });
  return { shapes, make };
}

afterEach(() => vi.unstubAllGlobals());

describe("SlideLink", () => {
  it("고른 도형과, 무늬가 넣은 것이면 그 모양을 읽는다", async () => {
    fakePowerPoint(["a", "b"], ["a"]);
    const link = new SlideLink();
    link.watch();
    await vi.waitFor(() => expect(link.picked).toHaveLength(2));
    expect(link.picked[0]).toMatchObject({ id: "a", icon: tag, picture: true, fillable: false });
    expect(link.picked[1].icon).toBeNull();
  });

  it("새로 생긴 도형에만 자리와 꼬리표와 설명을 단다", async () => {
    const { shapes, make } = fakePowerPoint([], []);
    const link = new SlideLink();
    const box = { left: 100, top: 50, width: 72, height: 72 };
    const done = await link.place(async () => void shapes.push(make("new")), {
      alt: "집",
      icon: tag as never,
      box,
    });
    expect(done).toBe("new");
    expect(shapes[2]).toMatchObject({ id: "new", altTextDescription: "집", ...box });
    expect(shapes[2].tags.add).toHaveBeenCalledWith("MUNUI", JSON.stringify(tag));
    expect(shapes[0].left).toBe(10);
  });

  it("새 도형을 찾지 못하면 null이라 원래 것을 지우지 않는다", async () => {
    fakePowerPoint([], []);
    expect(await new SlideLink().place(async () => {}, { alt: "" })).toBeNull();
  });
});

it("깨진 꼬리표는 없는 것으로 읽는다", () => {
  expect(readTag("{")).toBeNull();
  expect(readTag('{"setId":"tabler"}')).toBeNull();
  expect(readTag(JSON.stringify(tag))).toEqual(tag);
});
