<script lang="ts">
  import { resolve } from "$app/paths";
</script>

<svelte:head>
  <title>무늬 개인정보처리방침 · Munui Privacy Policy</title>
</svelte:head>

<main class={["mx-auto flex max-w-2xl flex-col gap-4 p-6"]}>
  <h1 class={["h2"]}>무늬 개인정보처리방침</h1>
  <p>시행일: 2026년 12월 16일</p>
  <p>
    무늬(Munui)는 PowerPoint 작업창에서 아이콘을 찾아 슬라이드에 넣는 추가 기능입니다. 무늬에는
    계정이 없습니다. 건의하기에 스스로 적어 보낸 것 말고는 아무것도 저장하지 않고, 광고와 사용 분석
    도구도 쓰지 않습니다.
  </p>
  <h2 class={["h4"]}>문서와 검색어</h2>
  <p>
    무늬는 프레젠테이션의 내용을 읽지 않습니다. 고른 아이콘을 슬라이드에 넣기만 합니다. 검색은
    사용자의 기기에서 하며 검색어를 어디에도 보내지 않습니다.
  </p>
  <h2 class={["h4"]}>건의하기</h2>
  <p>
    <a class={["text-primary-700-300 underline"]} href={resolve("/suggestions")}>건의하기</a>로 보낸
    내용과 적은 이름(선택), 공개 여부, 보낸 시각을 Cloudflare D1에 저장합니다. 공개 건의는 건의
    페이지에서 누구나 보고, 비공개 건의는 운영자와 보낸 작업창에서만 봅니다. 보낸 건의를 다시 보게
    하려고 작업창(브라우저)에 무작위 열쇠를 하나 만들어 그 안에 기억해 두고, 서버에는 그 열쇠를 되돌릴 수
    없게 바꾼 값(SHA-256)만 건의와 함께 저장합니다. 이 열쇠에는 이름이나 기기 정보가 들어 있지 않습니다.
    보낼 때의 IP 주소는 너무 잦은 요청을 막는 데만 쓰고 저장하지 않습니다. 보낸 건의를 지우고 싶으면
    건의하기로 알려 주세요.
  </p>
  <h2 class={["h4"]}>외부 서비스에 보내는 요청</h2>
  <p>
    화면과 아이콘을 받을 때 아래 서비스에 요청이 갑니다. 웹 요청이므로 IP 주소와 브라우저 정보,
    요청한 파일의 주소가 전달되며, 각 회사의 방침에 따라 처리됩니다.
  </p>
  <ul class={["list-disc pl-6"]}>
    <li>Cloudflare: 무늬의 화면 파일과 아이콘 목록, 건의 저장</li>
    <li>Google(fonts.gstatic.com): 화면에 보이는 아이콘과 고른 아이콘의 그림</li>
    <li>Microsoft(appsforoffice.microsoft.com): PowerPoint와 연결하는 Office.js</li>
  </ul>
  <p>
    문의: <a class={["text-primary-700-300 underline"]} href={resolve("/support")}>무늬 지원</a>
  </p>

  <section lang="en" class={["flex flex-col gap-4 border-t border-surface-200-800 pt-4"]}>
    <h2 class={["h2"]}>Munui Privacy Policy</h2>
    <p>Effective December 16, 2026</p>
    <p>
      Munui (무늬) is a PowerPoint add-in that finds icons and inserts them into slides. It has no
      accounts, stores nothing except what you send through the suggestion page, and uses no
      advertising or analytics.
    </p>
    <p>
      Munui does not read the content of your presentation. It only inserts the icon you choose.
      Searches run on your device and search terms are not sent anywhere.
    </p>
    <p>
      The <a class={["text-primary-700-300 underline"]} href={resolve("/suggestions")}
        >suggestion page</a
      > stores the text you send, the name you enter (optional), whether it is public, and when it was
      sent, in Cloudflare D1. Public suggestions are visible to everyone on that page; private ones only
      to the operator. Your IP address is used only to limit how often suggestions can be sent and is
      not stored. To have a suggestion removed, ask through the suggestion page.
    </p>
    <p>
      To load its screen and icons, Munui makes web requests to Cloudflare (add-in files and icon
      list, stored suggestions), Google (fonts.gstatic.com, icon images) and Microsoft
      (appsforoffice.microsoft.com, Office.js). These requests carry your IP address, browser
      information and the address of the requested file, and each company handles them under its own
      policy.
    </p>
    <p>
      Contact: <a class={["text-primary-700-300 underline"]} href={resolve("/support")}
        >Munui support</a
      >
    </p>
  </section>
</main>
