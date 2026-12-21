import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, lazyPlugins, type Plugin } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";
import type { PlatformProxy } from "wrangler";

// PowerPoint는 작업창을 https로만 연다. `vp run certs`가 만든 개발용 인증서가 있으면 쓴다.
const certDir = join(homedir(), ".office-addin-dev-certs");
const certFile = join(certDir, "localhost.crt");
const keyFile = join(certDir, "localhost.key");
const https =
  existsSync(certFile) && existsSync(keyFile)
    ? { cert: readFileSync(certFile), key: readFileSync(keyFile) }
    : undefined;

/** Node 요청을 Worker가 받는 Request로 옮긴다. https 개발 서버는 HTTP/2라 주소가 `:authority`에 온다. */
async function toRequest(req: IncomingMessage, protocol: string): Promise<Request> {
  const host = req.headers.host ?? req.headers[":authority"];
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined || key.startsWith(":")) continue;
    for (const item of Array.isArray(value) ? value : [value]) headers.append(key, item);
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return new Request(`${protocol}://${String(host)}${req.url ?? "/"}`, {
    method: req.method,
    headers,
    body: chunks.length ? Buffer.concat(chunks) : undefined,
  });
}

/** Worker의 답을 Node 응답으로 옮긴다. 몸은 오는 대로 흘려보낸다(찾기의 AI 그림은 한 줄씩 온다). */
async function send(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  if (response.body) for await (const chunk of response.body) res.write(chunk);
  res.end();
}

/**
 * 개발 서버에서 /api/*를 Worker 코드(worker/index.ts)로 돌린다. D1과 요청 수 제한은 wrangler의 로컬 대역이고 D1은
 * `.wrangler/state`에 남는다. 처음 부를 때 띄운다. `MUNUI_FAKE_AI=1`이면 Workers AI를 가짜(worker/fake-ai.ts)로 바꿔
 * 계정의 하루 한도를 쓰지 않고 화면 흐름을 본다. 이때는 원격 바인딩을 열지 않는다.
 */
function workerApi(): Plugin {
  return {
    name: "munui:worker-api",
    apply: "serve",
    configureServer(server) {
      let platform: Promise<PlatformProxy> | undefined;
      let fakeRunner: unknown;
      server.httpServer?.once("close", () => {
        void platform?.then((proxy) => proxy.dispose());
      });
      const protocol = server.config.server.https ? "https" : "http";
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        void (async () => {
          const fake = Boolean(process.env.MUNUI_FAKE_AI);
          platform ??= import("wrangler").then(({ getPlatformProxy }) =>
            getPlatformProxy(fake ? { remoteBindings: false } : {}),
          );
          let { env } = await platform;
          if (fake) {
            const { fakeAi } = (await server.ssrLoadModule("/worker/fake-ai.ts")) as {
              fakeAi: () => unknown;
            };
            fakeRunner ??= fakeAi();
            env = { ...env, AI: fakeRunner };
          }
          const worker = (await server.ssrLoadModule("/worker/index.ts")) as {
            handleApi: (request: Request, env: unknown) => Promise<Response>;
          };
          await send(res, await worker.handleApi(await toRequest(req, protocol), env));
        })().catch(next);
      });
    },
  };
}

/**
 * 배포판 이름: 빌드한 날(한국 시각)과 커밋, 예 `2026.12.17-3e6febb`. 작업창 도움말에 보여 사용자가 쓰는 판을 알려 줄
 * 수 있게 하고, SvelteKit이 새 판을 알아채는 데도 쓴다. git이 없으면 날짜만이다.
 */
function buildName(): string {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" })
    .format(new Date())
    .replaceAll("-", ".");
  try {
    const commit = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
    return `${day}-${commit}`;
  } catch {
    return day;
  }
}

export default defineConfig({
  fmt: {
    svelte: true,
    // scripts/sources/*.json은 스크립트가 한 줄로 쓰는 생성물(언어별 검색어, inert)이다.
    ignorePatterns: [
      "static/sets/**",
      "scripts/sources/*.json",
      "**/__snapshots__/**",
      "worker/worker-configuration.d.ts",
    ],
  },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  devtools: !process.env.VITEST && !process.argv.includes("build"),
  server: { port: 5173, strictPort: true, https },
  preview: { port: 5173, strictPort: true, https },
  plugins: lazyPlugins(() => [
    workerApi(),
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
        experimental: { async: true },
      },
      experimental: { forkPreloads: true },
      adapter: adapter(),
      version: { name: buildName() },
    }),
  ]),
  test: {
    expect: { requireAssertions: true },
    projects: [
      {
        extends: "./vite.config.ts",
        test: {
          name: "client",
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium", viewport: { width: 320, height: 720 } }],
          },
          include: ["src/**/*.svelte.{test,spec}.{js,ts}"],
          exclude: ["src/lib/server/**"],
        },
      },
      {
        extends: "./vite.config.ts",
        test: {
          name: "server",
          environment: "node",
          include: [
            "src/**/*.{test,spec}.{js,ts}",
            "scripts/**/*.{test,spec}.{js,ts}",
            "worker/**/*.{test,spec}.ts",
          ],
          exclude: ["src/**/*.svelte.{test,spec}.{js,ts}"],
        },
      },
    ],
  },
});
