// MCP 서버를 실제 프로토콜 요청으로 시험한다. 정적 파일은 `vp run sets`가 만든 것을 읽는다.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type { App } from "./api.js";
import { handleApi } from "./index.js";

vi.mock("./polyhaven.json", () => ({ default: [] }));

const origin = "https://munui.xiyo.dev";
const env = {
  ASSETS: {
    fetch: async (request: Request) => {
      const file = join(import.meta.dirname, "..", "static", new URL(request.url).pathname);
      return readFile(file).then(
        (data) => new Response(data),
        () => new Response("", { status: 404 }),
      );
    },
  },
  MCP_LIMIT: { limit: async () => ({ success: true }) },
  PHOTO_LIMIT: { limit: async () => ({ success: true }) },
  PIXABAY_KEY: "key",
} as unknown as App["Bindings"];

interface Answer {
  result: {
    tools?: {
      name: string;
      inputSchema: { properties: Record<string, { description?: string }> };
    }[];
    content?: { type: string; text?: string; mimeType?: string; data?: string }[];
    isError?: boolean;
    serverInfo?: { name: string };
  };
}
async function rpc(method: string, params: unknown = {}): Promise<Answer["result"]> {
  const response = await handleApi(
    new Request(`${origin}/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": "2025-06-18",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
    env,
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
  const text = await response.text();
  const line = text.startsWith("{") ? text : (/^data: (.+)$/m.exec(text)?.[1] ?? "");
  return (JSON.parse(line) as Answer).result;
}
const call = (name: string, args: unknown) => rpc("tools/call", { name, arguments: args });

afterEach(() => vi.unstubAllGlobals());

describe("MCP", () => {
  it("연결하면 이름과 도구 넷을 알린다", async () => {
    const hello = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "test", version: "1" },
    });
    expect(hello.serverInfo?.name).toBe("munui");
    const { tools } = await rpc("tools/list");
    expect(tools?.map((tool) => tool.name)).toEqual([
      "search_icons",
      "get_icons",
      "list_icon_sets",
      "search_photos",
    ]);
    expect(tools?.[0].inputSchema.properties.queries.description).toContain("concept");
  });

  it("한국어와 영어 뜻으로 여러 개를 한 번에 찾는다", async () => {
    const { content } = await call("search_icons", {
      queries: ["비용 절감", "teamwork", "채용"],
      limit: 5,
    });
    const lines = content?.[0].text?.split("\n") ?? [];
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/material-symbols\/(money_off|savings|trending_down)/);
    expect(lines[1]).toMatch(/material-symbols\/\w*group/);
    expect(lines[2]).toMatch(/person_add/);
  });

  it("세트에서만 찾고, 없는 세트는 까닭을 알린다", async () => {
    const { content } = await call("search_icons", { queries: ["house"], set: "tabler", limit: 3 });
    expect(content?.[0].text).toMatch(/^house: tabler\//);
    expect((await call("search_icons", { queries: ["house"], set: "없음" })).isError).toBe(true);
  });

  it("색과 배경을 입힌 SVG와 주소를 준다", async () => {
    const { content } = await call("get_icons", {
      ids: ["tabler/home", "tabler/no-such-icon"],
      color: "#2563EB",
      background: "circle",
      background_color: "#EEF2FF",
    });
    expect(content?.[0].text).toContain(
      `${origin}/api/icons/tabler/home.svg?color=2563eb&background=circle&background_color=eef2ff`,
    );
    expect(content?.[0].text).toContain('color="#2563eb"');
    expect(content?.[1].text).toContain("not found");
  });

  it("틀린 값은 고쳐 부를 수 있게 까닭을 준다", async () => {
    const { isError, content } = await call("get_icons", { ids: ["tabler/home"], color: "blue" });
    expect(isError).toBe(true);
    expect(content?.[0].text).toContain("color");
  });

  it("사진은 Unsplash에 묻지 않고 내려받을 주소와 출처를 준다", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (input: URL | string) => {
      asked.push(new URL(String(input)).hostname);
      return String(input).includes("pixabay.com/api")
        ? Response.json({
            totalHits: 1,
            hits: [
              {
                id: 195893,
                pageURL: "https://pixabay.com/en/blossom-195893/",
                tags: "meeting",
                webformatURL: "https://pixabay.com/get/abc_640.jpg",
                largeImageURL: "https://pixabay.com/get/abc_1280.jpg",
                imageWidth: 4000,
                imageHeight: 2250,
                user: "Josch13",
                user_id: 48777,
              },
            ],
          })
        : new Response("", { status: 404 });
    });
    const { content } = await call("search_photos", { query: "meeting" });
    expect(asked.some((host) => host.includes("unsplash"))).toBe(false);
    expect(content?.[0].text).toContain(`download: ${origin}/api/photos/pixabay/195893`);
    expect(content?.[0].text).toContain("Josch13, Pixabay");
  });

  it("브라우저로 열면 연결하는 법으로 보낸다", async () => {
    const response = await handleApi(
      new Request(`${origin}/mcp`, { headers: { Accept: "text/html" } }),
      env,
    );
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe("/connect");
  });
});

describe("아이콘 그림 주소", () => {
  const get = (path: string) => handleApi(new Request(`${origin}/api/icons/${path}`), env);

  it("SVG를 다른 사이트에도 열어 준다", async () => {
    const response = await get("lucide/house.svg?color=ff0000&size=96");
    expect(response.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(await response.text()).toMatch(/width="96".*#ff0000/s);
  });

  it("없는 아이콘과 틀린 이름은 404다", async () => {
    expect((await get("lucide/no-such.svg")).status).toBe(404);
    expect((await get("lucide/house.gif")).status).toBe(404);
    expect((await get("nothing/house.svg")).status).toBe(404);
  });
});
