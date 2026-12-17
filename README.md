# 무늬 (munui)

무늬는 겉에 새겨진 모양이다. 무늬는 PowerPoint 추가 기능으로, 작업창에서 아이콘을 검색하고 색·배경·크기를 정해 지금
슬라이드에 SVG 형식으로 넣는다.

지금은 시제품이다. 아이콘 세트 24개, 로고 세트 3개, 이모지·국기 세트 2개로 5만 7천여 개를 담는다. 첫 세트는 Google
[Material Symbols](https://fonts.google.com/icons)이고, 나머지는 [Iconify](https://iconify.design)가 모아 npm에 올린
`@iconify-json/<세트>`를 jsDelivr에서 받아 만든다. 세트는 출처 표시 없이 슬라이드에 쓸 수 있는 라이선스(MIT, ISC,
Apache-2.0, CC0)만 싣는다. 출처를 적어야 하는 CC BY 세트(Solar, Font Awesome 등)는 싣지 않는다.

한글 검색어는 Material Symbols에만 모델로 만들어 두었다. 다른 세트는 `vp run sets`가 Material의 같은 이름 아이콘에서
한글·영어 검색어와 인기도를 빌리고, 같은 이름이 없으면 이름의 낱말마다 Material에서 뽑은 뜻(`arrow` → 화살표)을 붙인다
(`scripts/sources/borrow.ts`). 국기는 나라 코드에 한글 나라 이름을 붙인다.

세트는 머리줄의 세트 단추가 여는 "세트 고르기"에서 고른다. 디자인(선, 면, 두 톤, 컬러, 로고)으로 거르고, 세트마다 같은 뜻의
견본 여섯을 그 디자인으로 그려 견준다. 세트의 디자인은 정의의 `looks`가 말하고, 견본은 `vp run sets`가
`static/sets/samples.json`으로 만든다(`scripts/sources/samples.ts`).

세트 고르기의 "전체 세트"는 모든 세트에서 한꺼번에 찾는다. `vp run sets`가 모든 세트의 이름·검색어·인기도를
`static/sets/index.json`에, 그림을 이름의 조각별로 `static/sets/shards/<세트>/<조각>.json`에 나눠 쓰고, 작업창은 보이는
칸이 든 조각만 받는다.

## 왜 만드나

디자인팀은 지금 Material 아이콘 사이트에서 아이콘을 내려받아 일러스트레이터로 옮긴 뒤 PowerPoint로 가져와 쓴다. 무늬는
이 과정을 PowerPoint 작업창 하나로 줄인다. Figma 플러그인처럼 검색해서 바로 넣는다.

같은 일을 하는 [Slides Icons](https://github.com/drankush/Slides-Icons)(MIT)가 있다. 무늬가 따로 있는 까닭은 둘이다.

- 우리가 직접 만들고 고치는 도구다. 필요한 기능을 바로 넣는다.
- 아이콘 세트가 정해진 묶음에 갇히지 않는다. 세트 하나는 정의 파일 하나와 목록 파서 하나로 붙고, 화면 코드는 건드리지
  않는다([세트 더하기](#세트-더하기)).

## 대상과 범위

- 대상: PowerPoint로 발표 자료를 만드는 디자인팀. Mac, Windows, 웹의 PowerPoint(`ImageCoercion 1.2` 지원판).
- 하지 않는 일
  - Word와 Excel 지원.
  - 인터넷 없이 쓰기. 작업창은 웹 페이지라 PowerPoint가 주소에서 받아 와야 열리고, 아이콘 그림도 세트의 원본
    서버(Material Symbols는 `fonts.gstatic.com`)에서 그때그때 받는다. Iconify 세트는 그림이 목록(`static/sets/<세트>.json`)에
    들어 있어 목록을 받은 뒤에는 기기에서 그린다. Iconify 공개 API는 요청이 많으면 막혀서 쓰지 않는다.

## 화면

320px 너비의 작업창을 기준으로 한다. 네 칸 격자를 선으로 나누고, 고른 것과 넣기 단추만 먹색 면으로 채운다. 위에서
아래로 이렇다.

- 검색창. 이름과 검색어(영어)로 찾는다. 결과는 맞은 정도, 다음으로 많이 쓰이는 순이다. 오른쪽 끝 "?"는 도움말이다:
  쓰는 법과 건의하기(아래 [건의](#건의), 브라우저로 연다).
- 접히는 "설정"과 칸 수. 설정은 배경(없음, 사각형, 둥근 사각형, 원)과 배경색 한 줄, 세트가 고르게 하는 값(Material
  Symbols는 스타일, 채움), 아이콘 출처, 라이선스다. 고른 배경은 접힌 줄에도 보인다. 칸 수는 2~4칸이고 3칸부터 이름도
  보인다. 고른 칸 수는 다음에도 그대로다. 고르기 칸은 펼친 목록까지 먹톤으로 그린다(`appearance: base-select`).
- 아이콘 격자. 60개씩 보이고 "더 보기"로 늘린다. 한 번 누르면 고르고, 두 번 누르면 지금 모양으로 바로 넣는다.
  키보드로는 Tab 한 번에 격자로 들어가 화살표, Home, End로 옮기고 Enter로 고른다.
- 넣기 판: 미리보기, 색, 굵기, 넣기와 복사 단추(글 없이 그림). 격자와 같은 네 칸에 맞춘다.
  - 굵기는 단계에 붙는 슬라이더(셀렉트 슬라이더)다. 단계마다 눈금이 있고 "300 Light"처럼 숫자와 이름을 보인다. 세트
    정의에서 `placement: "panel"`을 단 값이 이 줄에 온다. 없는 세트는 줄이 없다.
  - 크기는 고르지 않는다. 48pt로 넣고 PowerPoint에서 늘린다. SVG라 깨지지 않지만 선도 같이 굵어지므로, 두께는
    넣기 전에 굵기로 맞춘다.
  - 고르면 화면은 바로 바뀌고 미리보기 그림은 받는 대로 따라온다. 넣기와 복사는 누르는 순간의 모양을 받아 넣는다.
    넣거나 복사해도 문구를 띄우지 않고, 복사 단추가 잠깐 체크로 바뀐다. 실패만 글로 알린다. PowerPoint 밖(브라우저)에서는
    복사만 되고, 두 번 누르기도 복사가 된다.

## 건의

<https://munui.xiyo.dev/suggestions>가 건의 페이지다. 작업창 도움말, 소개 페이지 아래 줄, 지원 페이지가 이리로 온다.
GitHub 이슈와 달리 가입하지 않아도 된다.

- 폼: 내용(2,000자까지), 이름(선택, 40자까지), 공개 여부. 처음은 공개다. 보내면 내용만 비우고 이름과 공개 여부는 둔다.
- 공개 건의는 같은 페이지의 목록에 새것부터 20개씩 보이고, 운영자가 단 답이 그 아래에 붙는다. 비공개 건의는 목록과
  응답 어디에도 나오지 않고 운영자만 D1에서 읽는다.
- 저장은 D1 `bunny-holes-munui`의 `suggestions` 표다(`migrations/`). 내용, 이름, 공개 여부, 시각, 답만 두고 IP는 두지
  않는다.
- 막는 것: 보내기는 IP마다 1분에 5번까지(Workers Rate Limiting), 다른 출처의 요청과 JSON이 아닌 요청, 16KB 넘는
  요청은 받지 않는다.

운영자는 wrangler로 읽고 답한다. `--remote`를 빼면 로컬 D1이다.

```sh
# 새 건의(비공개 포함)
vpx wrangler d1 execute DB --remote --command "SELECT id, visibility, name, created_at, body FROM suggestions ORDER BY id DESC LIMIT 20"
# 답 달기. 공개 건의면 목록에 바로 보인다.
vpx wrangler d1 execute DB --remote --command "UPDATE suggestions SET answer = '다음 판에 넣겠습니다.', answered_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE id = 1"
# 목록에서 내리기(비공개로) 또는 지우기
vpx wrangler d1 execute DB --remote --command "UPDATE suggestions SET visibility = 'private' WHERE id = 1"
vpx wrangler d1 execute DB --remote --command "DELETE FROM suggestions WHERE id = 1"
```

## 설치

<https://munui.xiyo.dev>가 소개 페이지다. 작업창을 쓰는 모습을 줄인 움직이는 그림과 Windows, Mac의 한 줄 설치·삭제 명령, 자주
묻는 것이 있다. 회사 전체 배포 안내는 두지 않는다. 각자 한 줄로 설치한다. PowerPoint가 여는 작업창은 <https://munui.xiyo.dev/pane>이다. 예전 `/install`은 소개
페이지의 설치하기(`/#install`)로 보낸다.

고친 화면을 개발 서버로 열 때는 이렇게 한다.

```sh
vp install
vp run certs              # 처음 한 번. localhost 개발용 인증서를 키체인에 믿음으로 넣는다(관리자 암호를 묻는다).
vp run sets
vp run db:local           # 건의 페이지를 열 때. 로컬 D1(.wrangler/state)에 표를 만든다. 마이그레이션이 늘면 다시.
vp dev                    # https://localhost:5173 (소개), /pane (작업창), /suggestions (건의)
vp run sideload:mac:dev   # 주소를 localhost로 바꾼 manifest를 넣는다.
```

## 배포

- 화면과 Worker: `vp run deploy`가 빌드하고, D1에 아직 적용하지 않은 마이그레이션(`migrations/`)을 적용한 뒤
  정적 파일(`build/`)과 Worker(`worker/index.ts`)를 Cloudflare(`wrangler.jsonc`)의 <https://munui.xiyo.dev>에 올린다.
  Worker는 `/api/*`만 받고 나머지는 정적 파일이 바로 나간다. 화면만 바뀌면 이것으로 끝나고 다시 설치하지 않는다.
- 설치: `static/manifest.xml`, `manifest.windows.xml`, `install.sh`, `install.ps1`, `uninstall.ps1`도 같은 곳에서
  내려준다. Mac 설치(`install.sh`)는 `manifest.xml`을 PowerPoint의 `wef` 폴더에 넣는다. Windows 설치(`install.ps1`)는
  `manifest.xml`을 `%LOCALAPPDATA%\Munui`에 받고 그 폴더를 신뢰할 수 있는 공유 폴더 카탈로그
  (`WEF\TrustedCatalogs`, 주소는 `\\localhost\C$\...`)로 등록한다. 사용자가 홈 > 추가 기능 > 더 많은 추가 기능 > 공유
  폴더에서 한 번 추가하면 삽입 탭의 단추가 남는다. 그 주소를 읽지 못하면 리본 명령을 뺀 `manifest.windows.xml`을 개발자
  등록(`WEF\Developer`)으로 넣는다: 개발자 등록은 리본 명령 설치가 실패해 "추가 기능 로드 중 오류"가 난다
  ([OfficeDev/office-js#6973](https://github.com/OfficeDev/office-js/issues/6973)). manifest를 바꾸면 `Version`을 올리고
  `vp run manifest`로 `manifest.windows.xml`을 다시 만든다. 리본이 바뀌면 Windows 사용자는 공유 폴더에서 다시 추가해야
  한다. 1.0보다 낮은 판은 받지 않는다.
- Microsoft Marketplace: 게시자 등록에 회사용 계정이 필요해 보류했다.
- 스토어가 요구하는 [지원](https://munui.xiyo.dev/support)과 [개인정보처리방침](https://munui.xiyo.dev/privacy)
  페이지는 `src/routes/support`, `src/routes/privacy`다. 등록 문구와 심사 안내는 `docs/store/listing.md`에 있다.

## 한글 검색어

검색은 기기 안에서만 한다. 한글로 찾게 하려고 아이콘마다 한글 검색어(우리말 이름, 비슷한 말, 모양, 쓰이는 뜻)를
GPT-6-Luna로 한 번 만들어 `scripts/sources/<세트>.ko.json`에 두고, `vp run sets`가 목록에 합친다. 검색할 때마다 모델을
부르지 않으니 비용이 들지 않고 검색어도 밖으로 나가지 않는다. 새 아이콘이 생기면 `vp run sets` 뒤에 `vp run ko-terms`로
빠진 것만 만든다(Codex CLI에 로그인한 계정이 필요하다. 계정을 고르려면 `CODEX_HOME`을 준다).

아이콘마다 골라도 모양이 바뀌지 않는 설정 값(같은 SVG가 오는 스타일, 채움)은 `vp run inert`가 값별 SVG를 기본값과
견주어 `scripts/sources/<세트>.inert.json`에 적고, `vp run sets`가 목록에 합친다. 작업창은 그 값을 빼고 보인다.

## 개발

Vite+(`vp`)로 개발, 검사, 시험, 빌드를 한다. Node 판은 `package.json`의 `devEngines`가 정한다.

| 명령              | 하는 일                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| `vp run sets`     | 등록된 세트마다 원본에서 목록을 받아 `static/sets/<세트>.json`을 만든다                         |
| `vp run types`    | `wrangler.jsonc`로 Worker 타입 `worker/worker-configuration.d.ts`를 만든다. `vp install`도 한다 |
| `vp run db:local` | 로컬 D1에 마이그레이션을 적용한다                                                               |
| `vp dev`          | 개발 서버. `vp run certs`의 인증서가 있으면 https로 뜬다. `/api/*`는 Worker 코드가 받는다       |
| `vp run check`    | `svelte-check`, 포맷, 린트, 타입 검사(Worker 포함)                                              |
| `vp test`         | 시험. 순수 함수와 Worker는 node, 화면은 Playwright Chromium 브라우저 모드                       |
| `vp run build`    | 목록을 받고 `build/`에 정적 파일을 만든 뒤, 압축한 CSS에 소개 그림의 움직임이 남았는지 본다     |

화면 시험은 320×720에서 작업창을 그려 두 텍스트 스냅숏을 남긴다. 화면이 바뀌면 이 둘의 diff로 확인한다.

- `src/routes/__snapshots__/IconPicker.layout.txt`: 역할, 이름, 상태, 박스(x,y 너비×높이)의 트리.
- `src/routes/__snapshots__/IconPicker.contrast.md`: 글자마다 글자색, 배경색, 대비. AA(4.5) 미달이면 시험이 실패한다.

소개 페이지(`Landing.*`)와 건의 페이지(`Suggestions.*`)는 1280px과 390px에서 같은 두 스냅숏을 남긴다. Worker 시험
(`worker/suggestions.spec.ts`)은 wrangler의 로컬 workerd에서 메모리 D1과 요청 수 제한으로 돈다.

### 구조

SvelteKit 3(정적 어댑터, SSR 끔)과 Svelte 5, Tailwind 4와 Skeleton(먹 테마 `src/meok.theme.css`)이다. 배치는
[svelte-arch](https://github.com/bunny-holes/svelte-arch)의 FSD 규칙을 따른다(`.svelte-arch/config.json`).

- `src/lib/entities/icon-set`: 세트 정의(`lib/*.util.ts`), 검색, SVG 합성, 목록·SVG 요청(`api/icon-set.request.ts`),
  타입(`model/types.ts`).
- `src/routes`: 작업창. `IconPicker.container.svelte`가 목록과 SVG를 받아 `IconPicker.view.svelte`에 잇는다. 상태는
  `icon-picker.svelte.ts`, PowerPoint 연결은 `office-host.svelte.ts`.
- `src/lib/entities/suggestion`: 건의 타입(`model/types.ts`), 검사와 글자 수 한도(`lib/suggestion.util.ts`, Worker도
  쓴다), 요청(`api/suggestion.request.ts`).
- `src/routes/suggestions`: 건의 페이지. `Suggestions.container.svelte`가 `suggestion-board.svelte.ts`의 상태를
  `Suggestions.view.svelte`에 잇는다.
- `worker/`: Cloudflare Worker. `index.ts`가 `/api/*`를 받고 `suggestions.ts`가 D1에 넣고 읽는다. 타입 검사는
  `worker/tsconfig.json`이다.
- `migrations/`: D1 표. 바꿀 때는 파일을 고치지 말고 다음 번호로 더한다.
- `scripts/sets.ts`와 `scripts/sources/`: 세트 목록을 만드는 스크립트와 원본별 파서.

### 세트 더하기

1. `src/lib/entities/icon-set/lib/<세트>.util.ts`에 `IconSetDefinition`을 둔다: 이름, 라이선스, 고르게 할 값,
   SVG 주소를 만드는 `svgUrl`.
2. `registry.util.ts`의 `iconSets`에 더한다.
3. `scripts/sources/<세트>.ts`에 원본 목록을 `IconEntry[]`로 바꾸는 `parse`와 `url`을 두고 `scripts/sets.ts`의
   `sources`에 잇는다.
4. 정의와 파서의 시험을 둔다.

## 라이선스

MIT 또는 Apache-2.0 중에서 고른다(`LICENSE-MIT`, `LICENSE-APACHE`). 아이콘은 각 세트의 라이선스를 따른다(MIT,
Apache-2.0, ISC, CC0-1.0. 세트별 목록은 `/license`). 로고는 각 회사의 상표다.

PowerPoint와 Office는 Microsoft의 상표다. 무늬는 Microsoft, Google과 관계가 없다.
