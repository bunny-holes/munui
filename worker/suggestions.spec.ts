// 건의 API를 로컬 workerd의 D1(메모리)과 요청 수 제한으로 시험한다. 표는 migrations/의 SQL로 만든다.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { getPlatformProxy } from "wrangler";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vite-plus/test";
import type {
  MySuggestionList,
  SentSuggestion,
  SuggestionPage,
} from "../src/lib/entities/suggestion/model/types.js";
import worker, { handleApi } from "./index.js";

const origin = "https://munui.xiyo.dev";
const url = `${origin}/api/suggestions`;

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Env>>>;
let env: Env;

beforeAll(async () => {
  // AI 바인딩은 원격이라 시험에서는 잇지 않는다(remoteBindings: false).
  proxy = await getPlatformProxy<Env>({
    configPath: "wrangler.jsonc",
    persist: false,
    remoteBindings: false,
  });
  env = proxy.env;
  // 시험은 저장소 뿌리에서 돈다.
  for (const file of readdirSync("migrations").sort()) {
    const sql = readFileSync(join("migrations", file), "utf8").replace(/^--.*$/gm, "");
    const statements = sql.split(";").filter((statement) => statement.trim());
    await env.DB.batch(statements.map((statement) => env.DB.prepare(statement)));
  }
}, 30_000);

afterAll(async () => {
  await proxy?.dispose();
});

/** 요청 수 제한이 시험끼리 섞이지 않게 요청마다 다른 IP를 쓴다. */
let ip = 0;

function post(body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return handleApi(
    new Request(url, {
      method: "POST",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        "CF-Connecting-IP": `10.0.0.${++ip}`,
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    env,
  );
}

const list_ = (before?: number) => list(before);

async function list(before?: number): Promise<SuggestionPage> {
  const response = await handleApi(new Request(before ? `${url}?before=${before}` : url), env);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  return response.json();
}

beforeEach(async () => {
  await env.DB.exec("DELETE FROM suggestions");
});

describe("작업창 열쇠와 GET /api/suggestions/mine", () => {
  const me = "8f14e45f-ceea-467a-9c2b-1e1d2a3b4c5d";
  const other = "c9f0f895-fb98-4b9e-8a1c-0e2d3f4a5b6c";

  function mine(key: string | null): Promise<Response> {
    return handleApi(
      new Request(`${url}/mine`, { headers: key ? { "X-Munui-Client": key } : {} }),
      env,
    );
  }

  it("열쇠로 보낸 건의는 공개·비공개 모두 그 열쇠에만, 답과 함께 새것부터 돌아온다", async () => {
    const first = await post(
      { body: "비공개 건의", visibility: "private" },
      { "X-Munui-Client": me },
    );
    const sent: SentSuggestion = await first.json();
    expect(sent.suggestion).toBeNull();
    expect(sent.mine).toMatchObject({ body: "비공개 건의", visibility: "private", answer: null });
    await post({ body: "공개 건의", visibility: "public" }, { "X-Munui-Client": me });
    await post({ body: "남의 건의", visibility: "private" }, { "X-Munui-Client": other });
    await post({ body: "열쇠 없는 건의", visibility: "private" });
    await env.DB.prepare(
      "UPDATE suggestions SET answer = '넣겠습니다', answered_at = '2026-12-16T00:00:00Z' WHERE body = '비공개 건의'",
    ).run();

    const response = await mine(me);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const list: MySuggestionList = await response.json();
    expect(list.items.map((item) => [item.body, item.visibility, item.answer])).toEqual([
      ["공개 건의", "public", null],
      ["비공개 건의", "private", "넣겠습니다"],
    ]);
    // 비공개는 공개 목록에 여전히 없다.
    expect((await list_()).items.map((item) => item.body)).toEqual(["공개 건의"]);
  });

  it("열쇠는 해시로만 저장한다", async () => {
    await post({ body: "건의", visibility: "private" }, { "X-Munui-Client": me });
    const stored = await env.DB.prepare("SELECT client FROM suggestions").first<string>("client");
    expect(stored).toMatch(/^[0-9a-f]{64}$/);
    expect(stored).not.toContain(me.replaceAll("-", "").slice(0, 8));
  });

  it("열쇠가 없거나 모양이 틀리면 내 건의는 400이고, 틀린 열쇠로 보낸 건의는 열쇠 없이 저장한다", async () => {
    expect((await mine(null)).status).toBe(400);
    expect((await mine("1234")).status).toBe(400);
    const response = await post(
      { body: "건의", visibility: "private" },
      { "X-Munui-Client": "1234" },
    );
    expect(((await response.json()) as SentSuggestion).mine).toBeNull();
    expect(await env.DB.prepare("SELECT client FROM suggestions").first("client")).toBeNull();
  });
});

describe("POST /api/suggestions", () => {
  it("공개 건의를 저장하고 목록 맨 위에 올릴 건의를 돌려준다", async () => {
    const response = await post({
      body: "  SVG 말고 PNG도  ",
      name: " 디자인팀 ",
      visibility: "public",
    });
    expect(response.status).toBe(201);
    const sent: SentSuggestion = await response.json();
    expect(sent).toMatchObject({
      visibility: "public",
      suggestion: { body: "SVG 말고 PNG도", name: "디자인팀", answer: null, answeredAt: null },
    });
    expect(sent.suggestion?.createdAt).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
    expect((await list()).items).toEqual([sent.suggestion]);
  });

  it("비공개 건의는 저장하지만 응답과 목록에 싣지 않는다", async () => {
    const response = await post({ body: "고객사 이름이 든 건의", name: "", visibility: "private" });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ visibility: "private", suggestion: null, mine: null });
    expect((await list()).items).toEqual([]);
    const row = await env.DB.prepare("SELECT body, name, visibility FROM suggestions").first();
    expect(row).toEqual({ body: "고객사 이름이 든 건의", name: null, visibility: "private" });
  });

  it.each([
    [{ body: "   ", visibility: "public" }, "내용을 적어 주세요.", "body_empty"],
    [
      { body: "가".repeat(2001), visibility: "public" },
      "내용은 2,000자까지입니다.",
      "body_too_long",
    ],
    [
      { body: "좋아요", name: "가".repeat(41), visibility: "public" },
      "이름은 40자까지입니다.",
      "name_too_long",
    ],
    [
      { body: "좋아요", visibility: "everyone" },
      "공개와 비공개 중 하나를 골라 주세요.",
      "visibility_invalid",
    ],
    ["{not json", "건의를 읽지 못했습니다.", "suggestion_unreadable"],
  ])("틀린 건의는 400과 까닭(한국어 문구와 코드)을 준다: %j", async (body, error, code) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error, code });
    expect(await env.DB.prepare("SELECT count(*) AS n FROM suggestions").first("n")).toBe(0);
  });

  it("2,000자 건의는 받는다", async () => {
    const response = await post({ body: "가".repeat(2000), visibility: "public" });
    expect(response.status).toBe(201);
  });

  it("다른 출처나 Origin 없는 요청은 403이다", async () => {
    const draft = { body: "좋아요", visibility: "public" };
    expect((await post(draft, { Origin: "https://example.com" })).status).toBe(403);
    const response = await handleApi(
      new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      }),
      env,
    );
    expect(response.status).toBe(403);
  });

  it("JSON이 아니면 415, 너무 크면 413이다", async () => {
    const form = await post("body=hi", { "Content-Type": "application/x-www-form-urlencoded" });
    expect(form.status).toBe(415);
    const big = await post({ body: "a".repeat(20_000), visibility: "public" });
    expect(big.status).toBe(413);
  });

  it("같은 IP는 1분에 5번까지 보낸다", async () => {
    const statuses: number[] = [];
    for (let n = 0; n < 6; n++) {
      const response = await post(
        { body: `건의 ${n}`, visibility: "public" },
        { "CF-Connecting-IP": "10.9.9.9" },
      );
      statuses.push(response.status);
    }
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });
});

describe("GET /api/suggestions", () => {
  it("공개 건의만 새것부터 20개씩 주고, next로 다음 쪽을 받는다", async () => {
    // 30개 중 5의 배수 6개가 비공개다. 공개 24개가 20개와 4개로 나뉜다.
    for (let n = 1; n <= 30; n++) {
      await env.DB.prepare("INSERT INTO suggestions (body, visibility) VALUES (?1, ?2)")
        .bind(`건의 ${n}`, n % 5 === 0 ? "private" : "public")
        .run();
    }
    const first = await list();
    expect(first.items).toHaveLength(20);
    expect(first.items[0].body).toBe("건의 29");
    expect(first.items.at(-1)?.body).toBe("건의 6");
    expect(first.items.some((item) => item.body === "건의 20")).toBe(false);
    expect(first.next).toBe(first.items[19].id);

    const second = await list(first.next!);
    expect(second.items.map((item) => item.body)).toEqual(["건의 4", "건의 3", "건의 2", "건의 1"]);
    expect(second.next).toBeNull();
  });

  it("운영자가 적은 답이 함께 온다", async () => {
    const sent: SentSuggestion = await (
      await post({ body: "검정 말고 흰색 아이콘", visibility: "public" })
    ).json();
    await env.DB.prepare(
      "UPDATE suggestions SET answer = ?1, answered_at = '2026-12-17T01:00:00Z' WHERE id = ?2",
    )
      .bind("색 칸에서 흰색을 고르면 됩니다.", sent.suggestion!.id)
      .run();
    expect((await list()).items[0]).toMatchObject({
      answer: "색 칸에서 흰색을 고르면 됩니다.",
      answeredAt: "2026-12-17T01:00:00Z",
    });
  });

  it("before가 수가 아니면 처음 쪽이다", async () => {
    await post({ body: "하나", visibility: "public" });
    const response = await handleApi(new Request(`${url}?before=abc`), env);
    expect(((await response.json()) as SuggestionPage).items).toHaveLength(1);
  });
});

describe("Worker", () => {
  it("다른 방법은 405, 모르는 /api 주소는 404다", async () => {
    const put = await handleApi(new Request(url, { method: "PUT" }), env);
    expect(put.status).toBe(405);
    expect(put.headers.get("Allow")).toBe("GET, POST");
    expect((await handleApi(new Request(`${origin}/api/nothing`), env)).status).toBe(404);
  });

  it("/api 밖은 정적 파일로 넘긴다", async () => {
    const assets = { fetch: async () => new Response("page") } as unknown as Fetcher;
    const response = await worker.fetch(new Request(`${origin}/suggestions`), {
      ...env,
      ASSETS: assets,
    });
    expect(await response.text()).toBe("page");
  });
});
