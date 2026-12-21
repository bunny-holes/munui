import { describe, expect, it, vi } from "vite-plus/test";
import type { AiSet, SavedAiSet } from "#lib/entities/ai-set/index.js";
import { AiMaker, type AiMakerApi } from "./ai-maker.svelte.js";

const names = ["컵", "원두", "주전자", "빵", "케이크", "메뉴판", "영수증", "간판"];
const key = "8f14e45f-ceea-467a-9c2b-1e1d2a3b4c5d";

const aiSet = (change: Partial<AiSet> = {}): AiSet => ({
  id: "AbCdEf123456",
  topic: "커피 가게",
  style: "glyph",
  names,
  ready: Array(8).fill(false),
  versions: Array(8).fill(0),
  createdAt: "2026-12-21T00:00:00Z",
  mine: true,
  ...change,
});

function api(set: AiSet = aiSet()) {
  let saved: SavedAiSet[] = [];
  return {
    client: vi.fn(() => key),
    quota: vi.fn(async () => ({ left: 4, limit: 5, redrawLeft: 20, redrawLimit: 20 })),
    ideas: vi.fn(async () => ({ names: names.slice(0, 6) })),
    create: vi.fn(async () => set),
    set: vi.fn(async () => set),
    draw: vi.fn(async () => new Blob(["png"], { type: "image/png" })),
    redraw: vi.fn(async () => ({ png: new Blob(["again"], { type: "image/png" }), version: 1 })),
    upload: vi.fn(async () => {}),
    glyph: vi.fn(
      async (_id: string, index: number, version = 0) => `<svg>${index}.${version}</svg>`,
    ),
    picture: vi.fn(async () => new Blob(["done"], { type: "image/png" })),
    report: vi.fn(async () => {}),
    refine: vi.fn(async () => '<svg viewBox="0 0 1 1"><path d="M0 0Z"/></svg>'),
    library: {
      list: () => saved,
      save: (item: SavedAiSet) => (saved = [item, ...saved.filter((old) => old.id !== item.id)]),
      forget: (id: string) => (saved = saved.filter((old) => old.id !== id)),
    },
  } satisfies AiMakerApi;
}

describe("AiMaker", () => {
  it("제안받은 이름이 모자라면 빈칸으로 채우고, 8개를 다 적어야 만든다", async () => {
    const fake = api();
    const maker = new AiMaker(fake);
    maker.topic = "커피 가게";
    await maker.suggest();
    expect(maker.names).toEqual([...names.slice(0, 6), "", ""]);
    expect(maker.canMake).toBe(false);
    maker.setName(6, "영수증");
    maker.setName(7, "간판");
    expect(maker.canMake).toBe(true);
  });

  it("만들면 칸마다 그려 다듬어 올리고, 세트를 기억한다", async () => {
    const fake = api();
    const maker = new AiMaker(fake);
    maker.topic = "커피 가게";
    maker.names = [...names];
    await maker.make();
    expect(fake.create).toHaveBeenCalledWith({ topic: "커피 가게", names, style: "glyph" }, key);
    expect(fake.draw).toHaveBeenCalledTimes(8);
    expect(fake.upload).toHaveBeenCalledTimes(8);
    expect(fake.upload).toHaveBeenCalledWith(
      "AbCdEf123456",
      expect.any(Number),
      "glyph",
      '<svg viewBox="0 0 1 1"><path d="M0 0Z"/></svg>',
      key,
    );
    expect(maker.done).toBe(8);
    expect(maker.saved).toEqual([{ id: "AbCdEf123456", topic: "커피 가게", style: "glyph" }]);
    maker.select(2);
    expect(maker.selected).toBe(2);
  });

  it("남의 세트는 다 된 칸만 받고, 아직 없는 칸은 그리지 않는다", async () => {
    const ready = [true, true, false, true, true, true, true, true];
    const fake = api(aiSet({ mine: false, ready }));
    const maker = new AiMaker(fake);
    await maker.addShared("https://munui.xiyo.dev/s/AbCdEf123456");
    expect(fake.set).toHaveBeenCalledWith("AbCdEf123456", key);
    expect(fake.draw).not.toHaveBeenCalled();
    expect(fake.glyph).toHaveBeenCalledTimes(7);
    expect(maker.cells[2]).toMatchObject({ state: "failed" });
    expect(maker.cells[0]).toEqual({ state: "ready", svg: "<svg>0.0</svg>", png: null });
  });

  it("그리다 실패한 칸은 까닭을 두고 다시 그린다", async () => {
    const fake = api();
    fake.draw.mockRejectedValueOnce(new Error("AI가 답하지 않습니다."));
    const maker = new AiMaker(fake);
    maker.topic = "커피";
    maker.names = [...names];
    await maker.make();
    expect(maker.done).toBe(7);
    expect(maker.cells.find((cell) => cell.state === "failed")).toEqual({
      state: "failed",
      error: "AI가 답하지 않습니다.",
    });
    await maker.retry();
    expect(maker.done).toBe(8);
  });

  it("공유 주소가 아니면 받지 않고, 만들기가 거절되면 까닭을 둔다", async () => {
    const fake = api();
    fake.create.mockRejectedValueOnce(new Error("오늘은 세트를 5개까지 만들 수 있습니다."));
    const maker = new AiMaker(fake);
    await maker.addShared("커피");
    expect(maker.error).toContain("공유 주소");
    maker.topic = "커피";
    maker.names = [...names];
    await maker.make();
    expect(maker.error).toBe("오늘은 세트를 5개까지 만들 수 있습니다.");
    expect(maker.current).toBeNull();
  });

  it("고른 칸을 다시 그려 다듬어 올리고, 판을 올린다", async () => {
    const fake = api();
    const maker = new AiMaker(fake);
    await maker.start();
    maker.topic = "커피";
    maker.names = [...names];
    await maker.make();
    expect(maker.canRedraw).toBe(false);
    maker.select(3);
    expect(maker.canRedraw).toBe(true);
    fake.refine.mockResolvedValueOnce('<svg viewBox="0 0 2 2"><path d="M0 0Z"/></svg>');
    await maker.redraw(3);
    expect(fake.redraw).toHaveBeenCalledWith("AbCdEf123456", 3, key);
    expect(fake.upload).toHaveBeenLastCalledWith(
      "AbCdEf123456",
      3,
      "glyph",
      '<svg viewBox="0 0 2 2"><path d="M0 0Z"/></svg>',
      key,
    );
    expect(maker.cells[3]).toEqual({
      state: "ready",
      svg: '<svg viewBox="0 0 2 2"><path d="M0 0Z"/></svg>',
      png: null,
    });
    expect(maker.current?.versions[3]).toBe(1);
    expect(maker.redrawing).toBeNull();
    expect(fake.quota).toHaveBeenCalledTimes(3);
  });

  it("다시 그리기를 서버가 거절하면 칸을 그대로 두고 까닭을 보인다", async () => {
    const fake = api();
    fake.redraw.mockRejectedValueOnce(new Error("오늘은 칸을 20번까지 다시 그릴 수 있습니다."));
    const maker = new AiMaker(fake);
    maker.topic = "커피";
    maker.names = [...names];
    await maker.make();
    const before = maker.cells[1];
    maker.select(1);
    await maker.redraw(1);
    expect(maker.cells[1]).toEqual(before);
    expect(maker.error).toContain("20번");
    expect(maker.current?.versions[1]).toBe(0);
  });

  it("남의 세트와 오늘 몫이 없을 때는 다시 그리지 않는다", async () => {
    const fake = api(aiSet({ mine: false, ready: Array(8).fill(true) }));
    const maker = new AiMaker(fake);
    await maker.open("AbCdEf123456");
    maker.select(0);
    expect(maker.canRedraw).toBe(false);
    await maker.redraw(0);
    expect(fake.redraw).not.toHaveBeenCalled();

    const mine = api();
    mine.quota.mockResolvedValue({ left: 4, limit: 5, redrawLeft: 0, redrawLimit: 20 });
    const own = new AiMaker(mine);
    await own.start();
    own.topic = "커피";
    own.names = [...names];
    await own.make();
    own.select(0);
    expect(own.canRedraw).toBe(false);
  });
});
