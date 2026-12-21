# Microsoft Marketplace 등록 자료

Partner Center의 "Microsoft 365 and Copilot" 프로그램에 Office 추가 기능으로 낸다. 게시자는 **Bunny Holes**다. 게시자 등록은
마쳤고, 사업체 확인(Verification)을 Microsoft가 처리하는 중이다. 확인이 끝나야 제출할 수 있다.

| 칸               | 값                                                                       |
| ---------------- | ------------------------------------------------------------------------ |
| 이름             | 무늬                                                                     |
| 게시자           | Bunny Holes (manifest의 `ProviderName`과 같아야 한다)                    |
| 패키지           | `static/manifest.xml` (1.4.0.0)                                          |
| 로고             | `docs/store/logo-300.png` (300×300)                                      |
| 스크린숏         | `docs/store/screenshot-1.png` (1280×720, Windows PowerPoint 라이트 모드) |
| 지원 주소        | <https://munui.xiyo.dev/support>                                         |
| 개인정보처리방침 | <https://munui.xiyo.dev/privacy>                                         |
| 이용 약관        | Microsoft 표준 EULA                                                      |
| 가격             | 무료                                                                     |
| 언어             | 한국어                                                                   |

## 지원 범위

manifest의 요구 판은 `ImageCoercion 1.1`과 `PowerPointApi 1.2`다. 검사기(`vp dlx office-addin-manifest validate`)는
심사 대상을 Microsoft 365의 Windows·Mac·웹 PowerPoint와 Mac 2019 이상으로 잡는다. iPad와 PowerPoint 2013·2016은 빠진다.
SVG 넣기는 `ImageCoercion 1.2`가 필요해 작업창이 실행 중에 확인한다. manifest에 1.2를 적으면 검사기가 "지원하는 Office가
없다"며 거절한다. Office LTSC 2024는 Microsoft 문서상 `PowerPointApi 1.5`까지 지원한다.

## 제출 전 남은 일

- 사업체 확인 통과 (Partner Center → 계정 설정 → Legal info).
- PowerPoint 웹과 Mac에서 넣기·복사가 되는지 확인. 정책상 manifest가 대상으로 잡는 모든 플랫폼에서 동작해야 한다.
- 웹 PowerPoint를 Edge, Chrome, Firefox, Safari에서 확인하고, 키보드 없이 터치만으로 쓰이는지 확인.
- 로고 세트(브랜드 로고)가 상표 문제로 지적되면 그 세트를 빼고 낸다.
- 1.4.0.0 manifest를 배포해 라이브 `manifest.xml`과 맞춘다.

## 요약 (100자까지)

아이콘 5만 7천여 개를 한글로 찾아 색·굵기·배경을 정하고 슬라이드에 SVG로 바로 넣습니다.

## 설명

발표 자료를 만드는 디자이너와 기획자를 위한 PowerPoint 추가 기능입니다. 아이콘을 내려받고 다른 프로그램에서 색을 바꿔
가져오는 과정 없이, PowerPoint 작업창에서 찾아 바로 넣습니다.

- 아이콘·로고·이모지·국기 29개 세트, 5만 7천여 개를 한글이나 영어로 찾습니다. 전체 세트에서 한꺼번에 찾아 견줄 수도 있습니다.
- 세트를 디자인(선·면·두 톤·컬러·로고)으로 고르고, 굵기와 색, 사각형·원 배경을 정합니다.
- 두 번 누르거나 넣기 단추로 지금 모양 그대로 슬라이드에 넣습니다. SVG라 크게 늘려도 선명하고, 복사해 다른 곳에 붙일 수도 있습니다.
- 넣거나 복사한 아이콘을 이 기기에 남겨 두고 그때의 세트와 모양으로 다시 고릅니다.

계정이 필요 없고 무료입니다. 인터넷 연결이 필요합니다. 아이콘 세트는 출처 표시 없이 쓸 수 있는 라이선스(MIT, ISC,
Apache-2.0, CC0)만 싣습니다. 무늬는 Google, Microsoft와 관계가 없습니다.

This application is available in Korean.

## Notes for certification

No account or sample data is needed. The UI is in Korean.

1. Open a presentation. On the Insert tab, select 무늬 > 아이콘 (Icons). The task pane opens.
2. Type "home" in the search box (아이콘 검색) and press Enter.
3. Select an icon. Optionally change 색 (color), 굵기 (weight) or 배경 (background shape).
4. Double-click the icon, or select the insert button at the bottom of the pane (슬라이드에 넣기). The icon is inserted into
   the current slide as an SVG graphic.
5. The copy button next to it (SVG 복사) copies the icon to the clipboard.

Icon sets are open-source (MIT, ISC, Apache-2.0, CC0). Material Symbols images load from fonts.gstatic.com; other sets load
from https://munui.xiyo.dev.
