import { describe, expect, it, vi } from "vite-plus/test";
import type { AiSketchEvent } from "#lib/entities/ai-set/index.js";
import { ApiError } from "#lib/shared/i18n/index.js";
import { AiSketch, type AiSketchApi } from "./ai-sketch.svelte.js";

const costs = { set: 8, sketch: 4, redraw: 1 };
/** 1×1 PNG 몇 바이트를 base64로. 다듬기는 가짜라 내용은 읽지 않는다. */
const png = btoa("png");

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => (resolve = done));
  return { promise, resolve };
}

/** 소식을 시험이 정한 차례에 하나씩 보내는 가짜 Worker. */
function scripted(steps: (AiSketchEvent | { wait: Promise<void> })[]): AiSketchApi["draw"] {
  return async (_query, _style, onEvent) => {
    for (const step of steps) {
      if ("wait" in step) await step.wait;
      else onEvent(step);
    }
  };
}

function api(draw: AiSketchApi["draw"]) {
  return {
    draw: vi.fn(draw),
    quota: vi.fn(async () => ({ left: 40, limit: 40, costs })),
    refine: vi.fn(async (style: string) =>
      style === "glyph" ? '<svg viewBox="0 0 1 1"><path d="M0 0Z"/></svg>' : new Blob(["c"]),
    ),
  } satisfies AiSketchApi;
}

describe("AiSketch (찾기의 AI로 그리기)", () => {
  it("안 4개를 그리는 동안 칸마다 진행을 보이고, 온 그림부터 하나씩 채운다", async () => {
    const first = deferred();
    const rest = deferred();
    const fake = api(
      scripted([
        { type: "plan", subject: "cat", count: 4, left: 36 },
        { wait: first.promise },
        { type: "picture", index: 2, png },
        { wait: rest.promise },
        { type: "picture", index: 0, png },
        { type: "picture", index: 1, png },
        { type: "picture", index: 3, png },
        { type: "done", left: 36 },
      ]),
    );
    const sketch = new AiSketch(fake);
    await sketch.refreshQuota();
    const drawing = sketch.draw("  고양이 ");
    expect(fake.draw).toHaveBeenCalledWith("고양이", "glyph", expect.any(Function));
    expect(sketch.busy).toBe(true);
    expect(sketch.open).toBe(true);
    await vi.waitFor(() =>
      expect(sketch.cells.map((cell) => cell.state)).toEqual(Array(4).fill("drawing")),
    );
    expect(sketch.quota?.left).toBe(36);

    first.resolve();
    await vi.waitFor(() => expect(sketch.cells[2].state).toBe("ready"));
    expect(sketch.cells.map((cell) => cell.state)).toEqual([
      "drawing",
      "drawing",
      "ready",
      "drawing",
    ]);
    expect(sketch.done).toBe(1);
    expect(sketch.timing?.first).toEqual(expect.any(Number));
    expect(sketch.busy).toBe(true);

    rest.resolve();
    await drawing;
    expect(sketch.done).toBe(4);
    expect(sketch.busy).toBe(false);
    expect(sketch.timing?.all).toEqual(expect.any(Number));
    expect(sketch.cells[0]).toEqual({
      state: "ready",
      svg: '<svg viewBox="0 0 1 1"><path d="M0 0Z"/></svg>',
      png: null,
    });
    sketch.select(1);
    expect(sketch.selected).toBe(1);
  });

  it("컬러로 그리면 PNG로 채우고, 못 그린 안과 오지 않은 안은 실패로 둔다", async () => {
    const fake = api(
      scripted([
        { type: "plan", subject: "cat", count: 4, left: 36 },
        { type: "picture", index: 0, png },
        { type: "failed", index: 1, code: "ai_busy" },
        { type: "picture", index: 3, png },
      ]),
    );
    const sketch = new AiSketch(fake);
    sketch.style = "color";
    await sketch.draw("고양이");
    expect(fake.draw).toHaveBeenCalledWith("고양이", "color", expect.any(Function));
    expect(sketch.drawnStyle).toBe("color");
    expect(sketch.cells.map((cell) => cell.state)).toEqual(["ready", "failed", "failed", "ready"]);
    expect(sketch.cells[0]).toMatchObject({ svg: null, png: expect.any(Blob) });
    sketch.select(1);
    expect(sketch.selected).toBeNull();
  });

  it("오늘 남은 장수가 4장보다 적으면 그리지 못하고, Worker가 거절하면 까닭을 보인다", async () => {
    const fake = api(async () => {
      throw new ApiError(
        "오늘 남은 그림은 2장이라 4장을 그릴 수 없습니다.",
        429,
        "quota_exceeded",
        {
          limit: 40,
          left: 2,
          need: 4,
        },
      );
    });
    fake.quota.mockResolvedValue({ left: 2, limit: 40, costs });
    const sketch = new AiSketch(fake);
    await sketch.refreshQuota();
    expect(sketch.enough).toBe(false);
    expect(sketch.canDraw).toBe(false);
    // 남은 수를 모를 때(받지 못했을 때)는 그려 보고 Worker의 거절을 보인다.
    sketch.quota = null;
    await sketch.draw("고양이");
    expect(sketch.error).toBe(
      "오늘 남은 그림은 2장이라 4장을 그릴 수 없습니다(하루 40장). 내일 다시 와 주세요.",
    );
    expect(sketch.cells).toEqual([]);
    expect(sketch.open).toBe(true);
  });

  it("닫으면 늦게 온 그림을 버린다", async () => {
    const gate = deferred();
    const fake = api(
      scripted([
        { type: "plan", subject: "cat", count: 4, left: 36 },
        { wait: gate.promise },
        { type: "picture", index: 0, png },
      ]),
    );
    const sketch = new AiSketch(fake);
    const drawing = sketch.draw("고양이");
    sketch.close();
    gate.resolve();
    await drawing;
    expect(sketch.cells).toEqual([]);
    expect(sketch.open).toBe(false);
  });
});
