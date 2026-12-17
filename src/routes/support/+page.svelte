<script lang="ts">
  import { resolve } from "$app/paths";
</script>

<svelte:head>
  <title>무늬 지원 · Munui Support</title>
</svelte:head>

<main class={["mx-auto flex max-w-2xl flex-col gap-4 p-6"]}>
  <h1 class={["h2"]}>무늬 지원</h1>
  <p>PowerPoint 작업창에서 아이콘을 찾아 색과 배경, 굵기를 정하고 슬라이드에 넣습니다.</p>
  <h2 class={["h4"]}>쓰는 법</h2>
  <ol class={["list-decimal pl-6"]}>
    <li>삽입 탭에서 무늬 &gt; 아이콘을 누릅니다.</li>
    <li>한글이나 영어로 검색하고 아이콘을 고릅니다. 예: 집, 저장, chart</li>
    <li>
      색과 굵기를 정하고(배경은 설정에서) 아래의 넣기 단추(검은 칸)를 누릅니다. 크기는 넣은 뒤
      PowerPoint에서 늘립니다.
    </li>
  </ol>
  <p>
    아이콘을 두 번 누르면 지금 모양 그대로 바로 넣습니다. 작업창 오른쪽 위의 ? 단추에 쓰는 법과
    건의하기가 있습니다.
  </p>
  <h2 class={["h4"]}>안 될 때</h2>
  <ul class={["list-disc pl-6"]}>
    <li>작업창이 비어 있으면 인터넷 연결을 확인하고 작업창을 닫았다가 다시 엽니다.</li>
    <li>넣기 단추가 눌리지 않으면 PowerPoint를 최신 판으로 올립니다.</li>
  </ul>
  <p>
    건의, 문의, 오류 신고:
    <a class={["text-primary-700-300 underline"]} href={resolve("/suggestions")}>건의하기</a>. 가입
    없이 보냅니다. 공개로 보내면 누구나 보니, 회사나 문서 이야기가 들어가면 비공개로 보내세요.
  </p>
  <p>
    <a class={["text-primary-700-300 underline"]} href={`${resolve("/")}#install`}>설치</a> ·
    <a class={["text-primary-700-300 underline"]} href={resolve("/privacy")}>개인정보처리방침</a>
  </p>

  <section lang="en" class={["flex flex-col gap-4 border-t border-surface-200-800 pt-4"]}>
    <h2 class={["h2"]}>Munui Support</h2>
    <ol class={["list-decimal pl-6"]}>
      <li>On the Insert tab, select 무늬 &gt; 아이콘 (Icons).</li>
      <li>Search in English, for example "home", and select an icon.</li>
      <li>
        Set the color, weight and background, then select the insert button (the black cell). Resize
        the icon in PowerPoint afterwards.
      </li>
    </ol>
    <p>
      Double-click an icon to insert it right away. The ? button shows these tips and a link to the
      suggestion page.
    </p>
    <p>
      Suggestions, questions and bug reports:
      <a class={["text-primary-700-300 underline"]} href={resolve("/suggestions")}
        >suggestion page</a
      >. No account is needed. Public suggestions are visible to everyone, so choose private when
      yours mentions your company or document content.
    </p>
  </section>
</main>
