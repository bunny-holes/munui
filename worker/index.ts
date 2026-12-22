// 무늬 Worker. 화면은 정적 파일(build/)에서 바로 나가고, wrangler.jsonc의 run_worker_first가 /api/*와 /s/*만 여기로
// 보낸다.
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { aiSets } from "./ai-sets.js";
import { refuse, type App } from "./api.js";
import { suggestions } from "./suggestions.js";

const app = new Hono<App>()
  .use("/api/*", async (c, next) => {
    await next();
    if (!c.res.headers.has("Cache-Control")) c.header("Cache-Control", "no-store");
  })
  .route("/api/suggestions", suggestions)
  .route("/api/ai", aiSets)
  .all("/api/*", () => {
    throw refuse(404, "not_found");
  })
  // 공유 세트(/s/<id>)는 미리 그린 한 쪽(/s)이 주소에서 id를 읽어 보인다.
  .get("/s/*", (c) => c.env.ASSETS.fetch(new URL("/s", c.req.url)))
  .all("*", (c) => c.env.ASSETS.fetch(c.req.raw))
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
