<!-- @component 건의 페이지 배선: 열 때 공개 건의를 받아 Suggestions 화면에 잇고, 보내기와 더 받기를 Worker에 맡긴다. -->
<script lang="ts">
  import { onMount } from "svelte";
  import Suggestions from "./Suggestions.view.svelte";
  import { SuggestionBoard } from "./suggestion-board.svelte.js";

  const board = new SuggestionBoard();

  onMount(() => {
    void board.load();
  });
</script>

<Suggestions
  items={board.items}
  next={board.next}
  loading={board.loading}
  failure={board.failure}
  sending={board.sending}
  error={board.error}
  sent={board.sent}
  onSend={(draft) => board.send(draft)}
  onEdit={() => board.edit()}
  onMore={() => board.more()}
  onRetry={() => board.load()}
/>
