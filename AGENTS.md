# 에이전트 안내

## 명령은 Vite+(`vp`)로만

의존성 설치를 포함해 모든 명령을 `vp`와 `vpx`로 부른다. `node`, `npm`, `npx`, `pnpm`, `pnpx`, `yarn`, `bun`, `bunx`를 직접 부르지
않는다. Node와 pnpm은 `vp` 안쪽에서 쓰인다: `package.json`의 `devEngines`에 적힌 판(Node 26.15.0, pnpm 12.29.0)을 `vp`가 받아
대신 부른다. 셸의 `node`, `pnpm`은 mise, Homebrew, Bun 같은 다른 관리자의 것일 수 있어 판이 맞는다는 보장이 없다.

| 할 일                             | 명령                                             | 쓰지 않는 것                                  |
| --------------------------------- | ------------------------------------------------ | --------------------------------------------- |
| 의존성 설치                       | `vp install`                                     | `npm install`, `pnpm install`, `bun install`  |
| CI처럼 잠금 파일 그대로 설치      | `vp install --frozen-lockfile`                   | `npm ci`, `pnpm install --frozen-lockfile`    |
| 패키지 더하기                     | `vp add <패키지>`, 개발용은 `vp add -D <패키지>` | `npm install <패키지>`, `pnpm add`            |
| 패키지 빼기                       | `vp remove <패키지>`                             | `npm uninstall`, `pnpm remove`                |
| 패키지 올리기                     | `vp update [<패키지>]`                           | `npm update`, `pnpm update`                   |
| 오래된 패키지 보기, 들어온 까닭   | `vp outdated`, `vp why <패키지>`                 | `pnpm outdated`, `pnpm why`                   |
| `package.json` 스크립트           | `vp run <스크립트>`                              | `npm run`, `pnpm run`                         |
| 설치된 실행 파일                  | `vpx <실행 파일>`                                | `npx`, `pnpm exec`                            |
| 스크립트 파일(임시 스크립트 포함) | `vpx <파일.ts>`, `vpx <파일.mjs>`                | `node <파일>`, `tsx`, `ts-node`, `bun <파일>` |
| Node 판 확인, 그 판으로 명령 실행 | `vp env current`, `vp env exec -- <명령>`        | `node -v`, `nvm`, `mise`                      |
| 설치하지 않고 한 번 실행          | `vp dlx <패키지>`                                | `npx <패키지>`, `pnpx`, `bunx`                |
| 개발 서버, 빌드, 미리 보기        | `vp dev`, `vp run build`, `vp preview`           | `vite`, `npm run dev`                         |
| 시험                              | `vp test run`, 지켜보기는 `vp test`              | `vitest`, `npm test`                          |
| 포맷, 린트, 전체 검사             | `vp fmt`, `vp lint`, `vp run check`              | `prettier`, `eslint`, `oxlint`                |

- `package.json`의 `scripts`에 새 명령을 적을 때도 `vp`나 `vpx`로 적는다. 스크립트 안에서 이미 설치된 실행 파일(`svelte-check`, `wrangler` 등)을 이름으로 부르는 것은 괜찮다.
- 문서(README, PR 본문, 이슈)에 적는 명령도 같은 표를 따른다.
- 설치가 실패하면 다른 패키지 관리자로 우회하지 말고 `vp install`의 오류를 읽고 고친다. 설치 때 돌 스크립트는 `pnpm-workspace.yaml`의 `allowBuilds`가 정한다.
- 처음 받은 작업 폴더에서는 `vp install` 다음에 `vp run sets`를 돌려야 `static/sets/`의 아이콘 목록이 생기고 시험과 빌드가 돈다.
- `vp install`이 Worker 타입 `worker/worker-configuration.d.ts`를 만든다. `wrangler.jsonc`의 바인딩을 바꾸면 `vp run types`로 다시 만든다. 개발 서버에서 건의 페이지를 열려면 `vp run db:local`로 로컬 D1에 표를 만든다.
