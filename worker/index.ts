// 무늬 Worker. 화면은 정적 파일(build/)에서 바로 나가고, wrangler.jsonc의 run_worker_first가 /api/*와 /s/*만 여기로
// 보낸다.
import { handleAi } from "./ai-sets.js";
import { handleMine, handleSuggestions, json } from "./suggestions.js";

/** /api/* 요청을 받는다. 개발 서버(vite.config.ts)도 이 함수를 부른다. */
export function handleApi(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url);
  if (pathname === "/api/suggestions") return handleSuggestions(request, env);
  if (pathname === "/api/suggestions/mine") return handleMine(request, env);
  if (pathname.startsWith("/api/ai/")) return handleAi(request, env);
  return Promise.resolve(json({ error: "없는 주소입니다." }, 404));
}

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) return handleApi(request, env);
    // 공유 세트(/s/<id>)는 미리 그린 한 쪽(/s)이 주소에서 id를 읽어 보인다.
    if (pathname.startsWith("/s/")) return env.ASSETS.fetch(new URL("/s", request.url));
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
