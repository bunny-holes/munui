<div align="center">

<img src="static/icons/icon.svg" alt="" width="96" height="96" />

# 무늬 · munui

**Icons, straight into your slides.**<br />
**PowerPoint에서 아이콘을 찾아 바로 슬라이드에 넣습니다.**

[![Website](https://img.shields.io/badge/munui.xiyo.dev-101010?style=flat-square&logo=cloudflare&logoColor=white)](https://munui.xiyo.dev)
[![PowerPoint add-in](https://img.shields.io/badge/PowerPoint-add--in-101010?style=flat-square)](https://munui.xiyo.dev/#install)
[![Icons](https://img.shields.io/badge/icons-81%2C000%2B-101010?style=flat-square)](https://munui.xiyo.dev/license)
[![License](https://img.shields.io/badge/license-MIT%20%2F%20Apache--2.0-101010?style=flat-square)](#license--라이선스)

[English](#english) · [한국어](#한국어) · [Website](https://munui.xiyo.dev) · [Try it](https://munui.xiyo.dev/#try)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/hero.dark.svg" />
  <img src="docs/readme/hero.light.svg" width="720" alt="PowerPoint 창. 오른쪽 무늬 작업창에서 하트 아이콘을 찾아 고르고 굵기를 올린 뒤 두 번 누르면, 하트가 슬라이드에 들어가고 크게 늘어난다. / A PowerPoint window: in the munui pane on the right, a heart icon is searched, picked, made bolder, then double-clicked into the slide and scaled up." />
</picture>

<sub><b>Search → pick → set the weight → double-click → it's on the slide, as SVG.</b><br />
찾고 → 고르고 → 굵기를 정하고 → 두 번 누르면 → 슬라이드에 SVG로 들어갑니다.</sub>

<br /><br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/sets.dark.svg" />
  <img src="docs/readme/sets.light.svg" width="880" alt="세트 열 개의 같은 뜻 견본 여섯(집, 검색, 별, 하트, 설정, 사람): Material Symbols, Tabler Icons, Phosphor, Lucide, Heroicons, Material Design Icons, Fluent UI Color, Fluent Emoji, SVG Logos, Circle Flags. / Six matching samples from ten of the 58 sets." />
</picture>

<sub>The same six icons across ten of the 58 sets · 58개 세트 가운데 열 개의 같은 견본 여섯</sub>

</div>

---

## English

**munui** (무늬, Korean for _pattern_ — the shape carved on a surface) is an icon specimen book for PowerPoint: 58 icon
sets bound into one task pane. Leaf through them, choose the set that suits your deck, match its weight, color and
background, and place it on the current slide as crisp SVG.

### Features

|                                 |                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **81,000+ icons, 58 sets**      | Material Symbols, Tabler, Phosphor, Lucide, Fluent UI, Heroicons, brand logos, Fluent Emoji, circle flags and more. |
| **Search in Korean or English** | Every set is searchable in both languages, on device. Search all sets at once and compare them side by side.        |
| **Pick by design**              | Filter sets by look — line, fill, two-tone, color, logo — and compare the same six samples across sets.             |
| **Weight, color, background**   | Step through weights, pick any color, and lay a square, rounded or circle background behind the icon.               |
| **Insert or copy**              | Double-click or press _Insert_ to place the icon as it looks right now. Copy the SVG to paste anywhere else.        |
| **Edit on the slide**           | Select an inserted icon to swap it, restyle several at once, or load it back into the pane.                         |
| **Photos that fit**             | Select a shape or picture and the photo is cropped to its place and ratio.                                          |
| **Works in AI apps**            | Add `https://munui.xiyo.dev/mcp` to Claude or ChatGPT ([how to](https://munui.xiyo.dev/connect)). No sign-up.       |
| **History**                     | Icons you inserted or copied are kept on this device with their set and style, ready to pick again.                 |
| **Sharp at any size**           | Everything lands as SVG, so it stays sharp however far you scale it.                                                |

Only sets that can be used on slides without attribution (MIT, ISC, Apache-2.0, CC0) are included.

### Install

One line, then restart PowerPoint completely.

**Windows** — PowerShell

```powershell
irm https://munui.xiyo.dev/install.ps1 | iex
```

Then add it once: **Home › Add-ins › More Add-ins › Shared Folder › 무늬 › Add**. The
[install section](https://munui.xiyo.dev/#install) has a 33-second screen recording of these steps.

**Mac** — Terminal (open PowerPoint once first, allow access if asked)

```sh
curl -fsSL https://munui.xiyo.dev/install.sh | sh
```

Then open it from **Home › Add-ins › 무늬**.

From then on it lives at **Insert › 무늬 › Icons**. To remove it, run
`irm https://munui.xiyo.dev/uninstall.ps1 | iex` (Windows) or `curl -fsSL https://munui.xiyo.dev/install.sh | sh -s -- remove`
(Mac). You can [try the task pane in your browser](https://munui.xiyo.dev/#try) without installing anything.

Works with current Microsoft 365 PowerPoint that supports SVG insertion. Verified on Windows; Mac and the web are being
tested. An internet connection is needed to open the pane and fetch icons; icons already inserted are saved in the file.

### Development

Everything runs through Vite+ (`vp`); it fetches the Node and pnpm versions pinned in
`package.json`.

```sh
vp install
vp run sets       # build the icon lists in static/sets/
vp run db:local   # local D1 tables for the suggestion page
vp dev            # landing on /, task pane on /pane, suggestions on /suggestions
vp test run       # unit + browser tests with text snapshots
vp run check      # svelte-check, format, lint, types
```

SvelteKit 3 (static, no SSR) · Svelte 5 · Tailwind 4 + Skeleton · Cloudflare Workers + D1. See the Korean section for
architecture, deployment and how to add an icon set.

### Feedback

Send ideas or problems at <https://munui.xiyo.dev/suggestions> — no sign-up needed — or open an issue here.

---

## 한국어

**무늬**는 PowerPoint 작업창에서 아이콘과 사진을 찾아 지금 슬라이드에 바로 넣는 추가 기능이다. 떠오르는 업무 말로 찾고, 굵기·색·배경을
맞춰 두 번 누르면 들어간다.

### 하는 일

|                             |                                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **58개 세트, 8만 1천여 개** | 아이콘 세트 45개, 로고 세트 7개, 이모지·그림·국기 세트 6개. Material Symbols, Tabler, Phosphor, Lucide 등.                              |
| **뜻으로 찾기**             | 모든 세트를 한글과 영어로 기기 안에서 찾는다. "비용 절감", "리스크" 같은 업무 말도 그 뜻의 그림으로 잇는다.                             |
| **사진**                    | Unsplash, Pixabay, 한국관광공사 등 11곳의 사진·일러스트·텍스처를 한 번에 찾아 넣는다.                                                   |
| **디자인으로 고르기**       | 세트를 선·면·두 톤·컬러·로고로 거르고, 같은 뜻의 견본 여섯으로 견준다.                                                                  |
| **굵기·색·배경**            | 굵기를 단계로 고르고, 색을 정하고, 사각형·둥근 사각형·원 배경을 깐다.                                                                   |
| **넣기와 복사**             | 두 번 누르거나 넣기 단추로 지금 모양 그대로 넣는다. SVG로 복사해 다른 곳에 붙일 수도 있다.                                              |
| **슬라이드에서 고치기**     | 넣은 아이콘을 고르면 자리와 크기를 지킨 채 바꾸고, 여러 개의 색과 배경을 한 번에 맞추고, 작업창으로 불러와 고친다.                      |
| **틀에 맞는 사진**          | 도형이나 그림을 고르고 넣으면 그 자리와 비율로 잘라 넣는다.                                                                             |
| **즐겨찾기 순서**           | 아이콘과 사진에 별을 달고, 끌거나 Alt+화살표로 순서를 바꾼다.                                                                           |
| **AI 앱에서**               | Claude나 ChatGPT에 `https://munui.xiyo.dev/mcp`를 더하면 AI가 아이콘과 사진을 찾아 쓴다([연결하는 법](https://munui.xiyo.dev/connect)). |
| **PowerPoint 밖에서**       | <https://munui.xiyo.dev/pane>을 브라우저로 열어 그림(PNG)으로 복사한다. Chrome과 Edge에서는 앱으로 설치된다.                            |
| **기록**                    | 넣거나 복사한 아이콘을 이 기기에 남겨 두고, 그때의 세트와 모양으로 다시 고른다.                                                         |
| **늘려도 선명**             | SVG로 들어가 크게 늘려도 선이 깨지지 않는다.                                                                                            |

### 설치

한 줄을 실행하고 PowerPoint를 완전히 껐다 다시 연다.

**Windows** — PowerShell

```powershell
irm https://munui.xiyo.dev/install.ps1 | iex
```

그다음 한 번 추가한다: **홈 › 추가 기능 › 더 많은 추가 기능 › 공유 폴더 › 무늬 › 추가**.
[소개 페이지의 설치하기](https://munui.xiyo.dev/#install)에 이 과정을 찍은 33초 영상이 있다.

**Mac** — 터미널(PowerPoint를 한 번 연 뒤, 접근을 물으면 허용)

```sh
curl -fsSL https://munui.xiyo.dev/install.sh | sh
```

그다음 **홈 › 추가 기능 › 무늬**로 연다.

그 뒤로는 **삽입 › 무늬 › 아이콘**에 있다. 지울 때는 Windows는 `irm https://munui.xiyo.dev/uninstall.ps1 | iex`, Mac은
`curl -fsSL https://munui.xiyo.dev/install.sh | sh -s -- remove`를 실행한다. 설치하지 않고
[브라우저에서 작업창을 써 볼 수 있다](https://munui.xiyo.dev/#try).

SVG 넣기를 지원하는 최신 Microsoft 365 PowerPoint에서 된다. Windows에서 확인했고, Mac과 웹은 시험하는 중이다. 작업창과
아이콘 그림을 열 때 인터넷이 필요하고, 이미 넣은 아이콘은 파일 안에 저장된다.

### 왜 만드나

디자인팀은 지금 Material 아이콘 사이트에서 아이콘을 내려받아 일러스트레이터로 옮긴 뒤 PowerPoint로 가져와 쓴다. 무늬는
이 과정을 PowerPoint 작업창 하나로 줄인다. Figma 플러그인처럼 검색해서 바로 넣는다.

같은 일을 하는 [Slides Icons](https://github.com/drankush/Slides-Icons)(MIT)가 있다. 무늬가 따로 있는 까닭은 둘이다.

- 우리가 직접 만들고 고치는 도구다. 필요한 기능을 바로 넣는다.
- 아이콘 세트가 정해진 묶음에 갇히지 않는다. 세트 하나는 정의 파일 하나와 목록 파서 하나로 붙고, 화면 코드는 건드리지
  않는다([세트 더하기](#세트-더하기)).

### 대상과 범위

- 대상: PowerPoint로 발표 자료를 만드는 디자인팀. Mac, Windows, 웹의 PowerPoint(`ImageCoercion 1.2` 지원판).
- 하지 않는 일
  - Word와 Excel 지원.
  - 인터넷 없이 쓰기. 작업창은 웹 페이지라 PowerPoint가 주소에서 받아 와야 열리고, 아이콘 그림도 세트의 원본
    서버(Material Symbols는 `fonts.gstatic.com`)에서 그때그때 받는다. Iconify 세트는 그림이 목록(`static/sets/<세트>.json`)에
    들어 있어 목록을 받은 뒤에는 기기에서 그린다. Iconify 공개 API는 요청이 많으면 막혀서 쓰지 않는다.

### 아이콘 세트

첫 세트는 Google [Material Symbols](https://fonts.google.com/icons)이고, 나머지는 [Iconify](https://iconify.design)가 모아
npm에 올린 `@iconify-json/<세트>`를 jsDelivr에서 받아 만든다. 세트는 출처 표시 없이 슬라이드에 쓸 수 있는 라이선스(MIT,
ISC, Apache-2.0, CC0)만 싣는다. 출처를 적어야 하는 CC BY 세트(Solar, Font Awesome 등)는 싣지 않는다. 세트별 목록은
[/license](https://munui.xiyo.dev/license)에 있다.

세트는 머리줄의 세트 단추가 여는 "세트 고르기"에서 고른다. 디자인(선, 면, 두 톤, 컬러, 로고)으로 거르고, 세트마다 같은 뜻의
견본 여섯을 그 디자인으로 그려 견준다. 세트의 디자인은 정의의 `looks`가 말하고, 견본은 `vp run sets`가
`static/sets/samples.json`으로 만든다(`scripts/sources/samples.ts`).

세트 고르기의 "전체 세트"는 모든 세트에서 한꺼번에 찾는다. `vp run sets`가 모든 세트의 이름·검색어·인기도를
`static/sets/index.json`에, 그림을 이름의 조각별로 `static/sets/shards/<세트>/<조각>.json`에 나눠 쓰고, 작업창은 보이는
칸이 든 조각만 받는다.

### 화면

320px 너비의 작업창을 기준으로 한다. 네 칸 격자를 선으로 나누고, 고른 것과 넣기 단추만 강조색 면으로 채운다. 위에서
아래로 이렇다.

- 선은 세 단계다: 구조선(머리줄 아래, 격자와 넣기 판 사이 같은 큰 영역 경계, 가장 진함), 구획선(판 안의 줄 구분, 중간),
  세선(격자 칸·목록 항목 사이, 아주 연함). 굵기는 모두 1px이고 진하기로 나눈다. 고름과 포커스는 선이 아니라 면과 안쪽 굵은
  테두리다.
- 색은 먹에 아주 낮은 채도의 색온도를 넣는다(밝은 쪽은 살짝 따뜻한 종이, 어두운 쪽은 살짝 차가운 먹). 강조색은 쪽빛
  하나를 채도 세 단계로 쓴다: 높음(고른 칸, 넣기 같은 주요 동작), 중간(hover, 켠 토글), 낮음(옅은 바탕 강조).
  상태색은 채도를 낮춘 파스텔이다. 값은 `src/meok.theme.css` 끝에 있고 작업창(`data-pane`) 안에서만 쓰여 소개 페이지는
  그대로다.

- 머리줄: 아이콘·사진 탭, 검색칸, 기록(시계), 도움말(?)을 한 줄에 둔다. 이름과 검색어(한글·영어)로 찾고, 결과는 맞은 정도, 다음으로 많이 쓰이는 순이다.
  입력이 0.2초 멈추면 찾는다(Enter는 바로). 기록은 넣거나 복사한 아이콘(최근 48개)을 그때의 세트·모양과 함께 보인다.
  도움말은 쓰는 법, 세트 고르기, 건의하기(아래 [건의](#건의)), 버전(`빌드한 날-커밋`)을 보인다.
- 세트 고르기 단추와 칸 수(2~4칸, 3칸부터 이름도 보임). 고른 칸 수는 다음에도 그대로다.
- 아이콘 격자. 60개씩 이어서 보인다. 한 번 누르면 고르고, 두 번 누르면 지금 모양으로 바로 넣는다. 키보드로는 Tab 한 번에
  격자로 들어가 화살표, Home, End로 옮기고 Enter로 고른다. 지금 세트에 없으면 다른 세트에 몇 개 있는지 보이고 바로 옮긴다.
- 넣기 판: 미리보기, 이름, 별, 색, 스포이드가 한 줄이고, 배경(없음, 사각형, 둥근 사각형, 원)과 배경색, 최근 색은 접어 둔 설정에 있다. 세트가 고르게 하는 값(Material Symbols는
  스타일, 채움), 굵기, 넣기와 SVG 복사 단추(반반, 글 없이 그림). 격자와 같은 네 칸에 맞춘다.
  - 고른 아이콘에서 모양이 바뀌지 않는 설정 값은 빼고 보인다([한글 검색어](#한글-검색어) 아래 `inert`).
  - 굵기는 단계에 붙는 슬라이더(셀렉트 슬라이더)다. 단계마다 눈금이 있고 "300 Light"처럼 숫자와 이름을 보인다. 세트
    정의에서 `placement: "panel"`을 단 값이 이 줄에 온다. 없는 세트는 줄이 없다.
  - 크기는 고르지 않는다. 48pt로 넣고 PowerPoint에서 늘린다. SVG라 깨지지 않지만 선도 같이 굵어지므로, 두께는
    넣기 전에 굵기로 맞춘다.
  - 고르면 화면은 바로 바뀌고 미리보기 그림은 받는 대로 따라온다. 넣기와 복사는 누르는 순간의 모양을 받아 넣는다.
    넣거나 복사해도 문구를 띄우지 않고, 복사 단추가 잠깐 체크로 바뀐다. 실패만 글로 알린다. PowerPoint 밖(브라우저)에서는
    복사만 되고, 두 번 누르기도 복사가 된다.
- 사진 탭: 종류, 주제, 제공처를 심볼 한 줄로 고르고, 아래 줄에서 넣는 크기를 고른다. 고른 사진 위에는 작가 이름만 보이고, 작가·출처
  링크와 제공처 목록은 이 탭의 도움말(?)에 있다.

### 건의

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

### 소개 페이지

<https://munui.xiyo.dev>가 소개 페이지다. 먹톤의 격자, 선과 면으로 그리고, 스크롤하면 층마다 다른 빠르기로 움직인다(CSS
스크롤 연동 애니메이션, 움직임 줄이기 설정이면 정적). 작업창을 쓰는 모습을 줄인 움직이는 그림,
숫자 띠와 세트 이름 띠, 예시 슬라이드 세 장(`SlideSamples`), 기능, 브라우저에서 아이콘과 사진을 넣어 보는 써 보기, 아이콘 세트 견본, Windows와 Mac의 한 줄
설치·삭제 명령, 자주 묻는 것이 있다. 공유 그림은 `static/og.png`, 검색용 주소 목록은 `static/sitemap.xml`이다. 회사 전체 배포 안내는 두지
않는다. 각자 한 줄로 설치한다. PowerPoint가 여는 작업창은 <https://munui.xiyo.dev/pane>이다. 예전 `/install`은 소개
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

### 배포

- 화면과 Worker: `vp run deploy`가 빌드하고, D1에 아직 적용하지 않은 마이그레이션(`migrations/`)을 적용한 뒤
  정적 파일(`build/`)과 Worker(`worker/index.ts`)를 Cloudflare(`wrangler.jsonc`)의 <https://munui.xiyo.dev>에 올린다.
  Worker는 `/api/*`와 `/mcp`만 받고 나머지는 정적 파일이 바로 나간다. 화면만 바뀌면 이것으로 끝나고 다시 설치하지 않는다.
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

### 한글 검색어

검색은 기기 안에서만 한다. 한글로 찾게 하려고 Material Symbols의 아이콘마다 한글 검색어(우리말 이름, 비슷한 말, 모양, 쓰이는
뜻)를 GPT-6-Luna로 한 번 만들어 `scripts/sources/<세트>.ko.json`에 두고, `vp run sets`가 목록에 합친다. 검색할 때마다 모델을
부르지 않으니 비용이 들지 않고 검색어도 밖으로 나가지 않는다. 새 아이콘이 생기면 `vp run sets` 뒤에 `vp run ko-terms`로
빠진 것만 만든다(Codex CLI에 로그인한 계정이 필요하다. 계정을 고르려면 `CODEX_HOME`을 준다).

다른 세트는 `vp run sets`가 Material의 같은 이름 아이콘에서 한글·영어 검색어와 인기도를 빌리고, 같은 이름이 없으면 이름의
낱말마다 Material에서 뽑은 뜻(`arrow` → 화살표)을 붙인다(`scripts/sources/borrow.ts`). 국기는 나라 코드에 한글 나라 이름을
붙인다.

아이콘마다 골라도 모양이 바뀌지 않는 설정 값(같은 SVG가 오는 스타일, 채움)은 `vp run inert`가 값별 SVG를 기본값과
견주어 `scripts/sources/<세트>.inert.json`에 적고, `vp run sets`가 목록에 합친다. 작업창은 그 값을 빼고 보인다.

### 개발

Vite+(`vp`)로 개발, 검사, 시험, 빌드를 한다. Node 판은 `package.json`의 `devEngines`가 정한다.

| 명령                | 하는 일                                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| `vp run sets`       | 등록된 세트마다 원본에서 목록을 받아 `static/sets/<세트>.json`을 만든다                         |
| `vp run types`      | `wrangler.jsonc`로 Worker 타입 `worker/worker-configuration.d.ts`를 만든다. `vp install`도 한다 |
| `vp run db:local`   | 로컬 D1에 마이그레이션을 적용한다                                                               |
| `vp dev`            | 개발 서버. `vp run certs`의 인증서가 있으면 https로 뜬다. `/api/*`는 Worker 코드가 받는다       |
| `vp run check`      | `svelte-check`, 포맷, 린트, 타입 검사(Worker 포함)                                              |
| `vp test`           | 시험. 순수 함수와 Worker는 node, 화면은 Playwright Chromium 브라우저 모드                       |
| `vp run build`      | 목록을 받고 `build/`에 정적 파일을 만든 뒤, 압축한 CSS에 소개 그림의 움직임이 남았는지 본다     |
| `vp run deploy`     | 빌드, 원격 D1 마이그레이션, Cloudflare 배포                                                     |
| `vp run readme-art` | README 머리의 세트 견본 그림(`docs/readme/sets.*.svg`)을 만든다                                 |

화면 시험은 화면을 찍지 않고 텍스트 스냅숏을 남긴다. 화면이 바뀌면 이 파일들의 diff로 확인한다(`src/routes/__snapshots__/`).

- `*.layout.<운영체제>.txt`: 역할, 이름, 상태, 박스(x,y 너비×높이)의 트리. 기본 글꼴에 따라 1px씩 달라져 운영체제마다 둔다.
- `*.contrast.md`: 글자마다 글자색, 배경색, 대비. AA(4.5) 미달이면 시험이 실패한다.
- `HeroMotion.scene.txt`: 소개 페이지 첫 화면 그림의 마지막 장면에서 보이는 도형마다 그림 좌표의
  박스와 칠·선 색. 작업창 배치가 바뀌면 그림도 맞춰 고친다.

README 머리의 그림은 `docs/readme/`에 있다. 사용 장면(`hero.light.svg`, `hero.dark.svg`)은 `readme-art.svelte.spec.ts`가
소개 페이지 첫 화면 그림을 움직임과 색까지 담아 떼어 낸 것이라, 그림이 바뀌면 시험이 알리고 `vp test run -u`로 같이 고친다.
세트 견본(`sets.light.svg`, `sets.dark.svg`)은 `vp run sets` 뒤에 `vp run readme-art`로 다시 만든다.

작업창(`IconPicker.*`)은 320×720, 소개 페이지(`Landing.*`)와 건의 페이지(`Suggestions.*`)는 1280px과 390px에서 남긴다. Worker
시험(`worker/suggestions.spec.ts`)은 wrangler의 로컬 workerd에서 메모리 D1과 요청 수 제한으로 돈다.

#### 구조

SvelteKit 3(정적 어댑터, SSR 끔)과 Svelte 5, Tailwind 4와 Skeleton(먹 테마 `src/meok.theme.css`)이다. 배치는
[svelte-arch](https://github.com/bunny-holes/svelte-arch)의 FSD 규칙을 따른다(`.svelte-arch/config.json`).

- `src/lib/entities/icon-set`: 세트 정의(`lib/*.util.ts`), 검색, SVG 합성, 목록·SVG 요청(`api/icon-set.request.ts`),
  타입(`model/types.ts`).
- `src/routes`: 소개 페이지(`Landing.view.svelte`, 첫 화면 그림 `HeroMotion.view.svelte`)와 작업창.
  작업창은 `IconPicker.container.svelte`가 목록과 SVG를 받아 `IconPicker.view.svelte`에 잇는다. 상태는
  `icon-picker.svelte.ts`, 기록은 `saved-lists.svelte.ts`, PowerPoint 연결은 `office-host.svelte.ts`.
- `src/lib/entities/suggestion`: 건의 타입(`model/types.ts`), 검사와 글자 수 한도(`lib/suggestion.util.ts`, Worker도
  쓴다), 요청(`api/suggestion.request.ts`).
- `src/routes/suggestions`: 건의 페이지. `Suggestions.container.svelte`가 `suggestion-board.svelte.ts`의 상태를
  `Suggestions.view.svelte`에 잇는다.
- `src/lib/entities/photo`: 스톡 사진의 타입, 요청, 넣는 크기. 화면은 `src/routes/Photos.*`, 상태는 `photo-finder.svelte.ts`.
- `worker/`: Cloudflare Worker. `index.ts`가 `/api/*`를 받고 `suggestions.ts`가 D1에 넣고 읽는다. `photos.ts`는 스톡 사진을
  찾아 준다. 타입 검사는 `worker/tsconfig.json`이다.
- `migrations/`: D1 표. 바꿀 때는 파일을 고치지 말고 다음 번호로 더한다.
- `scripts/meaning.ts`와 `scripts/sources/meaning/`: 사진 검색어를 영어로 옮기는 뜻 표. 낱말을 더하거나 고칠 때는 갈래 파일이나
  `00-fixed.txt`에 `영어|한국어,…|일본어,…` 한 줄을 적고 `vp run sets`를 돌린다. 읽는 쪽은 `src/lib/shared/meaning`이다.
- `scripts/sets.ts`와 `scripts/sources/`: 세트 목록을 만드는 스크립트와 원본별 파서.

#### AI 연결(MCP)

`worker/mcp.ts`가 `/mcp`에서 [Model Context Protocol](https://modelcontextprotocol.io) 요청을 받는다. 읽기만 하는 공개 서버라 가입과 열쇠가 없고,
요청 사이에 아무것도 기억하지 않는다. 브라우저로 열면 안내(`/connect`)로 보낸다. 도구는 `search_icons`, `get_icons`(SVG·PNG), `list_icon_sets`,
`search_photos`(한도가 빠듯한 Unsplash는 뺀다)다. 그림은 `/api/icons/<세트>/<이름>.svg|png?color=…&background=…`로도 받는다.

- 아이콘 찾기는 `vp run find`(`vp run sets`에 들어 있다)가 만든 낱말 표 `static/sets/find/`를 읽는다. 목록을 통째로 뒤지면 Worker의 계산 시간을 넘는다.
- PNG를 그릴 때 Worker 계산 시간이 요청마다 20~150ms 든다. 무료 요금제의 기준(10ms)을 넘으므로 쓰는 사람이 늘면 유료 요금제로 올린다.
- 연결 시험: `claude mcp add --transport http munui https://munui.xiyo.dev/mcp`.

#### PowerPoint 판마다 다른 것

넣기, 바꾸기, 모양 맞추기는 `PowerPointApi 1.5`부터 된다. 도형 속 채우기는 1.8부터라, 그 아래(PowerPoint 2024 포함)에서는 잘라 낸 사진을 도형 위에
얹는다. 테마 색, 대체 텍스트, 실제 슬라이드 크기는 1.10부터 쓴다. 안 되는 것은 조용히 뺀다.

#### 스톡 사진 제공처

`worker/photo-sources.ts`의 `sources`에 이은 제공처를 한꺼번에 찾아 섞어 보인다. 하나가 막혀도 나머지가 보이고, 답은 제공처마다 하루 동안
Cloudflare 캐시에 둔다. 열쇠가 없는 제공처는 건너뛴다. Pixabay와 Wikimedia의 작은 그림은 한 번 받으면 R2(`THUMBS`)에 두고 다시 묻지 않는다.
Unsplash는 한도가 빠듯해 찾은 목록을 R2의 `lists/`에 30일(인기 사진은 하루) 두고 모두가 같이 쓴다. 그림은 두지 않고 주소만 둔다.

| 제공처                  | 비밀 값                                        | 한도                                                                           |
| ----------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------ |
| Unsplash                | `UNSPLASH_KEY`                                 | 처음에는 1시간 50번. 목록 한 쪽과 넣기 한 장이 한 번씩이다. 그림은 두지 않는다 |
| Pixabay                 | `PIXABAY_KEY`                                  | 1분 100번                                                                      |
| Pexels                  | `PEXELS_KEY`                                   | 1시간 200번, 달 2만 번                                                         |
| Openverse               | `OPENVERSE_KEY`(`<client id>:<client secret>`) | 1분 100번, 하루 1만 번                                                         |
| 한국관광공사 포토코리아 | `VISITKOREA_KEY`                               | 하루 1,000번. 공공누리 1유형이라 사진 안에 출처를 적어 넣는다                  |
| iNaturalist             | 없음                                           | 동식물 사진. 1분 60번, 하루 1만 번 아래로                                      |
| Poly Haven              | 없음                                           | 하늘·풍경·실내 파노라마와 텍스처. 목록은 `vp run polyhaven`으로 새로 받는다    |
| ambientCG               | 없음                                           | 배경 텍스처                                                                    |
| NASA                    | 없음                                           | 우주와 항공 사진. 사람이 나온 사진은 광고에 쓰지 못할 수 있다                  |
| Cleveland Museum of Art | 없음                                           | 명화                                                                           |
| Wellcome Collection     | 없음                                           | 옛 도감, 지도, 판화                                                            |
| PhyloPic                | 없음                                           | 생물 실루엣                                                                    |
| Wikimedia Commons       | 없음                                           | 붐비면 그때만 건너뛴다                                                         |

Openverse와 열쇠 없는 자료실(`worker/photo-archives.ts`)에서는 CC0와 퍼블릭 도메인만 찾는다. 영어로만 찾는 곳에는
한국어·일본어 검색어를 `worker/photo-words.ts`의 사전으로 옮겨 보낸다. 사전에 없는 말은 그곳에 묻지 않는다. 비밀 값은 `vpx wrangler secret put <이름>`(미리 보기는
`--env preview`)으로 넣고, 개발에서는 `.dev.vars`에 적는다. 받은 열쇠와 받은 곳은
`.secret`에 모아 둔다(둘 다 커밋하지 않는다). 제공처를 더하려면 `Source`를 하나 만들어
`sources`에 잇고 `photoSources`와 개인정보처리방침에 적는다.

#### 세트 더하기

1. `src/lib/entities/icon-set/lib/<세트>.util.ts`에 `IconSetDefinition`을 둔다: 이름, 라이선스, 고르게 할 값,
   SVG 주소를 만드는 `svgUrl`. Iconify 세트는 `iconify.util.ts`의 `iconifySpecs`에 하나를 더하면 된다.
2. `registry.util.ts`의 `iconSets`에 더한다.
3. `scripts/sources/<세트>.ts`에 원본 목록을 `IconEntry[]`로 바꾸는 `parse`와 `url`을 두고 `scripts/sets.ts`의
   `sources`에 잇는다.
4. 정의와 파서의 시험을 둔다.

---

## License · 라이선스

Code is dual-licensed under **MIT** or **Apache-2.0**, at your option ([`LICENSE-MIT`](LICENSE-MIT),
[`LICENSE-APACHE`](LICENSE-APACHE)). Icons follow the license of each set (MIT, Apache-2.0, ISC, CC0-1.0; per-set list at
[/license](https://munui.xiyo.dev/license)). Logos are trademarks of their owners. PowerPoint and Office are trademarks of
Microsoft. munui is not affiliated with Microsoft or Google.

코드는 MIT 또는 Apache-2.0 중에서 고른다. 아이콘은 각 세트의 라이선스를 따르고(MIT, Apache-2.0, ISC, CC0-1.0. 세트별
목록은 `/license`), 로고는 각 회사의 상표다. PowerPoint와 Office는 Microsoft의 상표다. 무늬는 Microsoft, Google과 관계가
없다.

<div align="center">
<sub>무늬 · made for slides · <a href="https://munui.xiyo.dev">munui.xiyo.dev</a></sub>
</div>
