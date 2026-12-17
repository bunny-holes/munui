# Microsoft Marketplace 등록 자료

Partner Center의 "Microsoft 365 and Copilot" 프로그램에 Office 추가 기능으로 낸다. 등록에는 회사용(Microsoft Entra) 계정이
필요해서 지금은 보류했다.

| 칸               | 값                                  |
| ---------------- | ----------------------------------- |
| 이름             | 무늬                                |
| 패키지           | `static/manifest.xml`               |
| 로고             | `docs/store/logo-300.png` (300×300) |
| 스크린숏         | 1280×720 PNG 한 장 이상. 아직 없다  |
| 지원 주소        | <https://munui.xiyo.dev/support>    |
| 개인정보처리방침 | <https://munui.xiyo.dev/privacy>    |
| 이용 약관        | Microsoft 표준 EULA                 |
| 가격             | 무료                                |
| 언어             | 한국어                              |

`static/manifest.xml`의 `ProviderName`은 Partner Center의 게시자 이름과 같아야 한다.

## 요약 (100자까지)

아이콘을 검색해 색과 배경, 크기를 정하고 슬라이드에 SVG로 넣습니다.

## 설명

발표 자료를 만드는 디자이너와 기획자를 위한 PowerPoint 추가 기능입니다. 아이콘을 내려받고 다른 프로그램에서 색을 바꿔
가져오는 과정 없이, PowerPoint 작업창에서 찾아 바로 넣습니다.

- Google Material Symbols 3,900여 개를 영어 이름과 검색어로 찾습니다.
- 스타일, 채움, 굵기를 고르고 색, 배경 모양, 크기를 정합니다.
- 아이콘은 SVG로 들어가 크게 늘려도 선명합니다.

계정이 필요 없고 무료입니다. SVG 넣기(ImageCoercion 1.2)를 지원하는 PowerPoint와 인터넷 연결이 필요합니다. 아이콘은
Google의 Material Symbols(Apache-2.0)이며, 무늬는 Google, Microsoft와 관계가 없습니다.

This application is available in Korean.

## Notes for certification

No account or sample data is needed. The UI is in Korean.

1. Open a presentation. On the Insert tab, select 무늬 > 아이콘 (Icons).
2. Type "home" in the search box and select the first icon.
3. Optionally change 색 (color), 크기 (size), 배경 (background shape) and 배경색 (background color).
4. Select 슬라이드에 넣기 (Insert into slide). The icon is inserted as an SVG into the current slide.

Icons are Google Material Symbols, licensed under Apache-2.0, loaded from fonts.gstatic.com.
