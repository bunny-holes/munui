// 무늬 Worker. 화면은 정적 파일(build/)에서 바로 나가고, wrangler.jsonc의 run_worker_first가 /api/*만 여기로 보낸다.
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { refuse, type App } from "./api.js";
import { icons } from "./icons.js";
import { mcp } from "./mcp.js";
import { photos } from "./photos.js";
import { suggestions } from "./suggestions.js";

const app = new Hono<App>()
  .use("/api/*", async (c, next) => {
    await next();
    if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
  })
  .route("/api/suggestions", suggestions)
  .route("/api/photos", photos)
  .route("/api/icons", icons)
  .route("/mcp", mcp)
  .all("/api/*", () => {
    throw refuse(404, "not_found");
  })
  // 정적 파일이 없을 때만 여기로 온다. static/_headers의 "1년 보관"이 404에도 붙으므로 떼어 낸다. 그대로 두면 배포하는 몇 초
  // 사이에 연 브라우저가 "없음"을 계속 믿어, 파일이 올라온 뒤에도 빈 화면만 보인다.
  .all("*", async (c) => {
    const found = await c.env.ASSETS.fetch(c.req.raw);
    if (found.status !== 404) return found;
    const missing = new Response(found.body, found);
    missing.headers.set("Cache-Control", "no-store");
    return missing;
  })
  .onError((error, c) => {
    if (error instanceof HTTPException) return error.getResponse();
    console.error(error);
    return c.text("Internal Server Error", 500);
  });

/** /api/* 요청을 받는다. 개발 서버(vite.config.ts)와 시험이 부른다. */
export async function handleApi(request: Request, env: Env): Promise<Response> {
  return app.fetch(request, env);
}

export default app;
