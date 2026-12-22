import { expect, it } from "vite-plus/test";
import worker from "./index.js";

const forever = "public, max-age=31536000, immutable";
const ask = (status: number) =>
  worker.fetch(new Request("https://munui.xiyo.dev/_app/immutable/a.js"), {
    ASSETS: {
      fetch: async () => new Response("", { status, headers: { "Cache-Control": forever } }),
    },
  } as unknown as Env);

it("없는 정적 파일의 답을 브라우저가 담아 두지 못하게 한다", async () => {
  const missing = await ask(404);
  expect(missing.status).toBe(404);
  expect(missing.headers.get("Cache-Control")).toBe("no-store");
  expect((await ask(200)).headers.get("Cache-Control")).toBe(forever);
});
