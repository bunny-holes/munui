// AI 세트 API를 로컬 workerd의 D1·R2(메모리)와 요청 수 제한으로 시험한다. Workers AI는 가짜(fakeAi)로 바꾼다.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vite-plus/test";
import type { AiQuota, AiSet, AiSketchEvent } from "../src/lib/entities/ai-set/model/types.js";
import { aiModels, type AiRunner } from "./ai-models.js";
import { perIpDailyPictures, pictureCosts } from "./ai-quota.js";
import { cellSeed, hideAfterReports } from "./ai-sets.js";
import worker, { handleApi } from "./index.js";

const origin = "https://munui.xiyo.dev";
const me = "8f14e45f-ceea-467a-9c2b-1e1d2a3b4c5d";
const other = "c9f0f895-fb98-4b9e-8a1c-0e2d3f4a5b6c";
const names = ["컵", "원두", "주전자", "빵", "케이크", "메뉴판", "영수증", "간판"];

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>;
let base: Env;

beforeAll(async () => {
  proxy = await getPlatformProxy<Env>({
    configPath: "wrangler.jsonc",
    persist: false,
    remoteBindings: false,
  });
  base = proxy.env;
  for (const file of readdirSync("migrations").sort()) {
    const sql = readFileSync(join("migrations", file), "utf8").replace(/^--.*$/gm, "");
    const statements = sql.split(";").filter((statement) => statement.trim());
    await base.DB.batch(statements.map((statement) => base.DB.prepare(statement)));
  }
}, 30_000);

afterAll(async () => {
  await proxy?.dispose();
});

/** PNG 머리(시그니처와 IHDR)만 있는 바이트. 검사는 머리만 읽는다. */
function pngHead(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}
const drawn = pngHead(512, 512);

/** 가짜 Workers AI. 막을 낱말이 든 글은 unsafe라 답한다. 부른 모델과 그림의 seed·프롬프트를 적어 둔다. */
function fakeAi(blocked = "폭탄") {
  const calls: string[] = [];
  const drawings: { seed: number; prompt: string }[] = [];
  const ai: AiRunner = {
    async run(model, inputs) {
      calls.push(model);
      const messages = (inputs as { messages?: { content: string }[] }).messages ?? [];
      const text = messages.map((message) => message.content).join("\n");
      if (model === aiModels.guard)
        return { response: text.includes(blocked) ? "\n\nunsafe\nS9" : "\n\nsafe" };
      if (model === aiModels.text) {
        // 바인딩은 JSON 답을 객체로 풀어 준다. 세트 정하기는 코드 울타리가 붙은 글로 와도 읽는다.
        const asked = /Names: (\[.*\])/.exec(text)?.[1];
        if (asked) {
          const items = (JSON.parse(asked) as string[]).map((name) => ({
            name,
            object: `${name} icon`,
          }));
          return { response: { items, palette: "x" } };
        }
        const items = names.map((name) => ({ name, object: `${name} icon` }));
        const plan = JSON.stringify({ items, palette: "teal, cream and coral" });
        return { response: `\`\`\`json\n${plan}\n\`\`\`` };
      }
      if (model === aiModels.image) {
        const form = await new Response(
          (inputs as { multipart: { body: ReadableStream; contentType: string } }).multipart.body,
          {
            headers: {
              "Content-Type": (inputs as { multipart: { contentType: string } }).multipart
                .contentType,
            },
          },
        ).formData();
        drawings.push({ seed: Number(form.get("seed")), prompt: form.get("prompt") as string });
        return { image: btoa(String.fromCharCode(...drawn)) };
      }
      throw new Error(`모르는 모델 ${model}`);
    },
  };
  return { ai, calls, drawings };
}

let fake = fakeAi();
let env: Env;

beforeEach(async () => {
  fake = fakeAi();
  env = { ...base, AI: fake.ai as unknown as Ai };
  await env.DB.exec("DELETE FROM ai_reports");
  await env.DB.exec("DELETE FROM ai_sets");
  await env.DB.exec("DELETE FROM ai_usage");
});

/** 요청 수 제한이 시험끼리 섞이지 않게 요청마다 다른 IP를 쓴다. */
let ip = 0;
const nextIp = () => `10.1.${Math.floor(++ip / 250)}.${ip % 250}`;

function call(
  path: string,
  init: RequestInit & { ip?: string; client?: string | null } = {},
): Promise<Response> {
  const { ip: from = nextIp(), client = me, ...rest } = init;
  const headers = new Headers(rest.headers);
  headers.set("CF-Connecting-IP", from);
  if (rest.method && rest.method !== "GET" && !headers.has("Origin")) headers.set("Origin", origin);
  if (client) headers.set("X-Munui-Client", client);
  return handleApi(new Request(`${origin}${path}`, { ...rest, headers }), env);
}

function postJson(path: string, body: unknown, init: { ip?: string; client?: string | null } = {}) {
  return call(path, {
    ...init,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function makeSet(style: "glyph" | "color" = "glyph", from?: string): Promise<AiSet> {
  const response = await postJson("/api/ai/sets", { topic: "커피 가게", style }, { ip: from });
  expect(response.status).toBe(201);
  return response.json();
}

/** NDJSON 답을 소식 배열로 읽는다. */
async function eventsOf(response: Response): Promise<AiSketchEvent[]> {
  const text = await response.text();
  return text
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as AiSketchEvent);
}

const quotaOf = async (from: string) =>
  (await (await call("/api/ai/quota", { ip: from })).json()) as AiQuota;

describe("POST /api/ai/sketches (찾기의 AI로 그리기)", () => {
  it("검색어를 거르고 묘사로 옮긴 뒤 seed가 다른 안 4개를 그려 한 줄씩 보낸다", async () => {
    const from = "10.180.0.1";
    const response = await postJson(
      "/api/ai/sketches",
      { query: "  고양이 ", style: "color" },
      { ip: from },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("application/x-ndjson");
    const events = await eventsOf(response);
    expect(events[0]).toEqual({
      type: "plan",
      subject: "컵 icon",
      count: 4,
      left: perIpDailyPictures - pictureCosts.sketch,
    });
    const pictures = events.filter((event) => event.type === "picture");
    expect(pictures.map((event) => event.index).sort((a, b) => a - b)).toEqual([0, 1, 2, 3]);
    expect(atob(pictures[0].png).length).toBe(drawn.length);
    expect(events.at(-1)).toEqual({ type: "done", left: perIpDailyPictures - 4 });
    expect(fake.calls.slice(0, 2)).toEqual([aiModels.guard, aiModels.text]);
    expect(fake.drawings).toHaveLength(4);
    expect(new Set(fake.drawings.map((drawing) => drawing.seed)).size).toBe(4);
    expect(fake.drawings[0].prompt).toContain("컵 icon as a flat color icon");
    // 그림은 서버에 남지 않는다.
    expect(
      (await env.AI_ICONS.list()).objects.filter((item) => !item.key.startsWith("sets/")),
    ).toEqual([]);
    expect((await quotaOf(from)).left).toBe(perIpDailyPictures - 4);
  });

  it("다 그릴 때까지 기다리지 않고 끝난 그림부터 보낸다", async () => {
    const gates: (() => void)[] = [];
    env = {
      ...env,
      AI: {
        run: async (model: string, inputs: unknown) => {
          if (model !== aiModels.image) return fake.ai.run(model, inputs);
          await new Promise<void>((resolve) => gates.push(resolve));
          return { image: btoa(String.fromCharCode(...drawn)) };
        },
      } as unknown as Ai,
    };
    const response = await postJson("/api/ai/sketches", { query: "고양이" });
    const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    const next = async (): Promise<AiSketchEvent> => {
      while (!buffer.includes("\n")) {
        const { value, done } = await reader.read();
        if (done) throw new Error("답이 끝났습니다.");
        buffer += value;
      }
      const line = buffer.slice(0, buffer.indexOf("\n"));
      buffer = buffer.slice(line.length + 1);
      return JSON.parse(line) as AiSketchEvent;
    };
    expect((await next()).type).toBe("plan");
    await expect.poll(() => gates.length).toBe(4);
    gates[2]();
    expect(await next()).toMatchObject({ type: "picture", index: 2 });
    gates[0]();
    expect(await next()).toMatchObject({ type: "picture", index: 0 });
    gates[3]();
    gates[1]();
    const rest = [await next(), await next(), await next()];
    expect(rest.map((event) => event.type)).toEqual(["picture", "picture", "done"]);
  });

  it("그리지 못한 장은 failed로 알리고 그 몫을 되돌린다", async () => {
    let drawnCount = 0;
    env = {
      ...env,
      AI: {
        run: async (model: string, inputs: unknown) => {
          if (model === aiModels.image && drawnCount++ === 1) throw new Error("down");
          return fake.ai.run(model, inputs);
        },
      } as unknown as Ai,
    };
    const from = "10.181.0.1";
    const events = await eventsOf(
      await postJson("/api/ai/sketches", { query: "고양이" }, { ip: from }),
    );
    expect(events.filter((event) => event.type === "picture")).toHaveLength(3);
    expect(events.filter((event) => event.type === "failed")).toEqual([
      { type: "failed", index: 1, code: "ai_busy" },
    ]);
    expect(events.at(-1)).toEqual({ type: "done", left: perIpDailyPictures - 3 });
    expect((await quotaOf(from)).left).toBe(perIpDailyPictures - 3);
  });

  it("Workers AI의 하루 무료분이 끝났으면 오늘 몫이 다 찼다고 429로 알린다", async () => {
    env = {
      ...env,
      AI: {
        run: () => Promise.reject(new Error("4006: you have used up your daily free allocation")),
      } as unknown as Ai,
    };
    const response = await postJson("/api/ai/sketches", { query: "고양이" });
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ code: "service_quota_exceeded" });
  });

  it("안전 검사에 걸리면 422이고 몫을 쓰지 않는다", async () => {
    const response = await postJson("/api/ai/sketches", { query: "폭탄" });
    expect(response.status).toBe(422);
    expect(fake.drawings).toHaveLength(0);
    expect(await env.DB.prepare("SELECT count(*) AS n FROM ai_usage").first("n")).toBe(0);
  });

  it("빈 검색어와 틀린 갈래는 400, 다른 출처는 403, AI가 답하지 않으면 503이다", async () => {
    expect((await postJson("/api/ai/sketches", { query: " " })).status).toBe(400);
    expect((await postJson("/api/ai/sketches", { query: "고양이", style: "3d" })).status).toBe(400);
    const foreign = await call("/api/ai/sketches", {
      method: "POST",
      headers: { Origin: "https://example.com", "Content-Type": "application/json" },
      body: JSON.stringify({ query: "고양이" }),
    });
    expect(foreign.status).toBe(403);
    expect(fake.calls).toEqual([]);
    env = {
      ...env,
      AI: {
        run: async () => {
          throw new Error("down");
        },
      } as unknown as Ai,
    };
    expect((await postJson("/api/ai/sketches", { query: "고양이" })).status).toBe(503);
  });

  it("남은 장이 모자라면 429이고 한 장도 쓰지 않는다(세트와 같은 몫이다)", async () => {
    const from = "10.182.0.1";
    // 세트 4개(32장)와 찾기 두 번(8장)으로 하루 40장을 다 쓴다.
    for (let n = 0; n < 4; n++) await makeSet("glyph", from);
    for (let n = 0; n < 2; n++)
      expect((await postJson("/api/ai/sketches", { query: "고양이" }, { ip: from })).status).toBe(
        200,
      );
    const over = await postJson("/api/ai/sketches", { query: "고양이" }, { ip: from });
    expect(over.status).toBe(429);
    expect(await over.json()).toMatchObject({
      code: "quota_exceeded",
      params: { limit: perIpDailyPictures, left: 0, need: pictureCosts.sketch },
    });
    expect((await quotaOf(from)).left).toBe(0);
  });
});

describe("POST /api/ai/sets", () => {
  it("주제만으로 세트를 열고, 이름과 묘사와 팔레트를 글 모델 한 번으로 정한다", async () => {
    const set = await makeSet();
    expect(set).toMatchObject({ topic: "커피 가게", style: "glyph", names, mine: true });
    expect(set.id).toMatch(/^[0-9A-Za-z]{12}$/);
    expect(set.ready).toEqual(Array(8).fill(false));
    expect(set.versions).toEqual(Array(8).fill(0));
    const row = await env.DB.prepare("SELECT owner, subjects, palette FROM ai_sets").first<{
      owner: string;
      subjects: string;
      palette: string;
    }>();
    expect(row?.owner).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.parse(row!.subjects)).toEqual(names.map((name) => `${name} icon`));
    expect(row?.palette).toBe("teal, cream and coral");
    expect(fake.calls).toEqual([aiModels.guard, aiModels.text]);
  });

  it("열쇠가 없거나 갈래가 틀리면 400, 주제가 걸리면 422이고 몫을 쓰지 않는다", async () => {
    const noKey = await postJson(
      "/api/ai/sets",
      { topic: "커피", style: "glyph" },
      { client: null },
    );
    expect(noKey.status).toBe(400);
    const style = await postJson("/api/ai/sets", { topic: "커피", style: "3d" });
    expect(style.status).toBe(400);
    const blocked = await postJson("/api/ai/sets", { topic: "폭탄 가게", style: "glyph" });
    expect(blocked.status).toBe(422);
    expect(await env.DB.prepare("SELECT count(*) AS n FROM ai_usage").first("n")).toBe(0);
  });

  it("글 모델이 이름을 다 주지 않으면 한 번 더 묻고, 그래도 모자라면 503이다", async () => {
    const texts: number[] = [];
    env = {
      ...env,
      AI: {
        run: async (model: string, inputs: unknown) => {
          if (model !== aiModels.text) return fake.ai.run(model, inputs);
          texts.push(1);
          const items = names.slice(0, 5).map((name) => ({ name, object: name }));
          return { response: { items, palette: "" } };
        },
      } as unknown as Ai,
    };
    expect((await postJson("/api/ai/sets", { topic: "커피", style: "glyph" })).status).toBe(503);
    expect(texts).toHaveLength(2);
    expect(await env.DB.prepare("SELECT count(*) AS n FROM ai_usage").first("n")).toBe(0);
  });

  it(`같은 IP는 하루 ${perIpDailyPictures}장까지 그리고(세트 하나 ${pictureCosts.set}장), IP는 해시로만 센다`, async () => {
    const from = "10.200.0.1";
    for (let n = 0; n < perIpDailyPictures / pictureCosts.set; n++) await makeSet("glyph", from);
    const over = await postJson("/api/ai/sets", { topic: "커피", style: "glyph" }, { ip: from });
    expect(over.status).toBe(429);
    const body = (await over.json()) as { error: string; code: string; params: unknown };
    expect(body.error).toContain("내일");
    expect(body).toMatchObject({
      code: "quota_exceeded",
      params: { limit: perIpDailyPictures, left: 0, need: pictureCosts.set },
    });
    // 다른 IP는 만든다.
    await makeSet("glyph", "10.200.0.2");
    const { results } = await env.DB.prepare("SELECT who FROM ai_usage").run<{ who: string }>();
    expect(results.some((row) => row.who.includes("10.200"))).toBe(false);
    expect(await quotaOf(from)).toEqual({
      left: 0,
      limit: perIpDailyPictures,
      costs: { set: 8, sketch: 4, redraw: 1 },
    });
  });

  it("서비스 전체 한도(AI_DAILY_PICTURES장)에 걸리면 429이고 그 IP의 몫은 되돌린다", async () => {
    env = { ...env, AI_DAILY_PICTURES: "16" as Env["AI_DAILY_PICTURES"] };
    await makeSet();
    await makeSet();
    const from = "10.201.0.1";
    const over = await postJson("/api/ai/sets", { topic: "커피", style: "glyph" }, { ip: from });
    expect(over.status).toBe(429);
    const body = (await over.json()) as { error: string; code: string };
    expect(body.error).toContain("무늬 전체");
    expect(body.code).toBe("service_quota_exceeded");
    expect((await quotaOf(from)).left).toBe(0);
    env = { ...env, AI_DAILY_PICTURES: "20" as Env["AI_DAILY_PICTURES"] };
    expect((await quotaOf(from)).left).toBe(4);
    // 서비스에 4장이 남아 찾기는 된다.
    expect((await postJson("/api/ai/sketches", { query: "커피" }, { ip: from })).status).toBe(200);
  });
});

describe("칸 그리기와 올리기", () => {
  const svg = '<svg viewBox="10 10 300 300"><path fill="red" d="M10 10 L300 10 L300 300 Z"/></svg>';

  it("만든 작업창만 그리고, 한 번 그린 칸은 다시 그리지 않는다", async () => {
    const set = await makeSet();
    const path = `/api/ai/sets/${set.id}/icons/0`;
    expect((await call(path, { method: "POST", client: other })).status).toBe(403);
    fake.calls.length = 0;
    const first = await call(path, { method: "POST" });
    expect(first.status).toBe(200);
    expect(first.headers.get("Content-Type")).toBe("image/png");
    expect(new Uint8Array(await first.arrayBuffer())).toEqual(drawn);
    const again = await call(path, { method: "POST" });
    expect(new Uint8Array(await again.arrayBuffer())).toEqual(drawn);
    expect(fake.calls).toEqual([aiModels.image]);
    expect((await call(`/api/ai/sets/${set.id}/icons/8`, { method: "POST" })).status).toBe(404);
  });

  it("단색 칸은 다시 쓴 SVG로 저장하고 누구나 받는다", async () => {
    const set = await makeSet();
    const path = `/api/ai/sets/${set.id}/icons/3`;
    const put = (body: string, client: string = me) =>
      call(path, { method: "PUT", client, headers: { "Content-Type": "image/svg+xml" }, body });
    // 그리기 전에는 받지 않는다.
    expect((await put(svg)).status).toBe(409);
    await call(path, { method: "POST" });
    expect((await put(svg, other)).status).toBe(403);
    expect((await put('<svg viewBox="0 0 1 1"><script>alert(1)</script></svg>')).status).toBe(400);
    expect((await put(svg)).status).toBe(204);
    expect((await put(svg)).status).toBe(409);

    const icon = await call(path, { client: null });
    expect(icon.status).toBe(200);
    expect(icon.headers.get("Content-Type")).toBe("image/svg+xml");
    expect(icon.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
    expect(await icon.text()).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 10 300 300"><path d="M10 10 L300 10 L300 300 Z"/></svg>',
    );
    const shared: AiSet = await (await call(`/api/ai/sets/${set.id}`, { client: other })).json();
    expect(shared.mine).toBe(false);
    expect(shared.ready).toEqual([false, false, false, true, false, false, false, false]);
    expect((await call(`/api/ai/sets/${set.id}/icons/4`, { client: null })).status).toBe(404);
  });

  it("컬러 칸은 정사각형 PNG만 받는다", async () => {
    const set = await makeSet("color");
    const path = `/api/ai/sets/${set.id}/icons/0`;
    await call(path, { method: "POST" });
    const put = (body: Uint8Array | string, type = "image/png") =>
      call(path, { method: "PUT", headers: { "Content-Type": type }, body });
    expect((await put(svg, "image/svg+xml")).status).toBe(415);
    expect((await put(pngHead(300, 200))).status).toBe(400);
    expect((await put("not a png")).status).toBe(400);
    expect((await put(pngHead(400, 400))).status).toBe(204);
    const icon = await call(path, { client: null });
    expect(icon.headers.get("Content-Type")).toBe("image/png");
    expect(new Uint8Array(await icon.arrayBuffer())).toEqual(pngHead(400, 400));
  });
});

describe("칸 다시 그리기", () => {
  const svg = '<svg viewBox="0 0 10 10"><path d="M0 0 L10 0 L10 10 Z"/></svg>';
  const redraw = (id: string, index: number, init: { ip?: string; client?: string | null } = {}) =>
    call(`/api/ai/sets/${id}/icons/${index}/redraw`, { method: "POST", ...init });

  it("만든 작업창만 다시 그리고, 새 seed로 그려 판을 올리고 다 됨 표시를 지운다", async () => {
    const set = await makeSet("color");
    const path = `/api/ai/sets/${set.id}/icons/2`;
    await call(path, { method: "POST" });
    const put = () =>
      call(path, {
        method: "PUT",
        headers: { "Content-Type": "image/png" },
        body: pngHead(64, 64),
      });
    expect((await put()).status).toBe(204);
    const seed = await env.DB.prepare("SELECT seed FROM ai_sets").first<number>("seed");
    expect(fake.drawings.map((drawing) => drawing.seed)).toEqual([seed]);
    expect(fake.drawings[0].prompt).toContain("teal, cream and coral");

    expect((await redraw(set.id, 2, { client: other })).status).toBe(403);
    const again = await redraw(set.id, 2);
    expect(again.status).toBe(200);
    expect(again.headers.get("X-Munui-Version")).toBe("1");
    expect(new Uint8Array(await again.arrayBuffer())).toEqual(drawn);
    expect(fake.drawings.map((drawing) => drawing.seed)).toEqual([seed, cellSeed(seed!, 1)]);
    const shared: AiSet = await (await call(`/api/ai/sets/${set.id}`)).json();
    expect(shared.ready[2]).toBe(false);
    expect(shared.versions).toEqual([0, 0, 1, 0, 0, 0, 0, 0]);
    // 다듬은 그림을 다시 올린다.
    expect((await put()).status).toBe(204);
    expect((await redraw(set.id, 2)).headers.get("X-Munui-Version")).toBe("2");
    expect((await redraw(set.id, 8)).status).toBe(404);
    expect((await call(`${path}/redraw`)).status).toBe(405);
  });

  it("다시 그리기는 1장씩 쓰고, 실패하면 되돌리고, 하루 몫을 다 쓰면 429다", async () => {
    const from = "10.210.0.1";
    const set = await makeSet("glyph", from);
    await call(`/api/ai/sets/${set.id}/icons/0`, { method: "POST", ip: from });
    await call(`/api/ai/sets/${set.id}/icons/0`, {
      method: "PUT",
      ip: from,
      headers: { "Content-Type": "image/svg+xml" },
      body: svg,
    });
    const down = env;
    env = {
      ...env,
      AI: {
        run: async () => {
          throw new Error("down");
        },
      } as unknown as Ai,
    };
    expect((await redraw(set.id, 0, { ip: from })).status).toBe(503);
    env = down;
    const left = async () => (await quotaOf(from)).left;
    expect(await left()).toBe(perIpDailyPictures - pictureCosts.set);
    // 실패한 다시 그리기는 칸을 건드리지 않는다.
    expect(((await (await call(`/api/ai/sets/${set.id}`)).json()) as AiSet).ready[0]).toBe(true);
    for (let n = 0; n < perIpDailyPictures - pictureCosts.set; n++)
      expect((await redraw(set.id, n % 8, { ip: from })).status).toBe(200);
    expect(await left()).toBe(0);
    const over = await redraw(set.id, 1, { ip: from });
    expect(over.status).toBe(429);
    expect(((await over.json()) as { error: string }).error).toContain("내일");
    // 다른 IP는 다시 그린다.
    expect((await redraw(set.id, 1, { ip: "10.210.0.2" })).status).toBe(200);
  });

  it("서비스 전체 한도도 같은 장수로 센다", async () => {
    env = { ...env, AI_DAILY_PICTURES: "10" as Env["AI_DAILY_PICTURES"] };
    const set = await makeSet();
    expect((await redraw(set.id, 0)).status).toBe(200);
    expect((await redraw(set.id, 1)).status).toBe(200);
    const over = await redraw(set.id, 2);
    expect(over.status).toBe(429);
    expect(((await over.json()) as { error: string }).error).toContain("무늬 전체");
  });

  it("이름을 바꿔 다시 그리면 칸 이름과 묘사를 바꾸고 그 묘사로 그린다", async () => {
    const set = await makeSet();
    const rename = (name: unknown) =>
      call(`/api/ai/sets/${set.id}/icons/1/redraw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
    expect((await rename("가".repeat(25))).status).toBe(400);
    expect((await rename("폭탄")).status).toBe(422);
    expect(fake.drawings).toHaveLength(0);
    const response = await rename("  텀블러 ");
    expect(response.status).toBe(200);
    expect(response.headers.get("X-Munui-Version")).toBe("1");
    expect(fake.drawings.at(-1)?.prompt).toContain("텀블러 icon");
    const shared: AiSet = await (await call(`/api/ai/sets/${set.id}`)).json();
    expect(shared.names[1]).toBe("텀블러");
    expect(shared.names[0]).toBe(names[0]);
    const row = await env.DB.prepare("SELECT subjects FROM ai_sets").first<{ subjects: string }>();
    expect(JSON.parse(row!.subjects)[1]).toBe("텀블러 icon");
  });
});

describe("신고", () => {
  it(`다른 IP ${hideAfterReports}곳에서 신고하면 내리고, 같은 IP는 하나로 센다`, async () => {
    const set = await makeSet();
    const path = `/api/ai/sets/${set.id}/report`;
    for (let n = 0; n < 2; n++)
      expect((await postJson(path, { reason: "불쾌한 그림" }, { ip: "10.250.0.1" })).status).toBe(
        201,
      );
    expect((await postJson(path, {}, { ip: "10.250.0.2" })).status).toBe(201);
    expect((await call(`/api/ai/sets/${set.id}`)).status).toBe(200);
    expect(await env.DB.prepare("SELECT count(*) AS n FROM ai_reports").first("n")).toBe(2);
    await postJson(path, { reason: "x" }, { ip: "10.250.0.3" });
    expect((await call(`/api/ai/sets/${set.id}`)).status).toBe(410);
    expect((await call(`/api/ai/sets/${set.id}/icons/0`)).status).toBe(410);
    const { results } = await env.DB.prepare("SELECT reporter FROM ai_reports").run<{
      reporter: string;
    }>();
    expect(results.every((row) => /^[0-9a-f]{64}$/.test(row.reporter))).toBe(true);
  });

  it("까닭이 너무 길면 400, 없는 세트는 404다", async () => {
    const set = await makeSet();
    const long = await postJson(`/api/ai/sets/${set.id}/report`, { reason: "가".repeat(201) });
    expect(long.status).toBe(400);
    expect((await postJson("/api/ai/sets/AAAAAAAAAAAA/report", {})).status).toBe(404);
  });
});

describe("Worker 주소", () => {
  it("모르는 방법은 405, 모르는 /api/ai 주소는 404다", async () => {
    expect((await call("/api/ai/sketches")).status).toBe(405);
    expect((await call("/api/ai/ideas", { method: "POST" })).status).toBe(404);
    expect((await call("/api/ai/quota", { method: "POST" })).status).toBe(405);
    expect((await call("/api/ai/nothing")).status).toBe(404);
    expect((await call("/api/ai/sets/short")).status).toBe(404);
  });

  it("공유 주소 /s/<id>는 미리 그린 /s 쪽을 준다", async () => {
    let asked = "";
    const assets = {
      fetch: async (input: RequestInfo | URL) => {
        asked = new URL(input instanceof Request ? input.url : input).pathname;
        return new Response("share page");
      },
    } as unknown as Fetcher;
    const response = await worker.fetch(new Request(`${origin}/s/AbCdEf123456`), {
      ...env,
      ASSETS: assets,
    });
    expect(await response.text()).toBe("share page");
    expect(asked).toBe("/s");
  });
});
