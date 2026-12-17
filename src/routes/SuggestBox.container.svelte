<!-- @component 작업창 안 건의 배선: 열 때 이 작업창의 건의를 받아 SuggestBox에 잇고, 보내기를 Worker에 맡긴다. -->
<script lang="ts">
  import { onMount } from "svelte";
  import SuggestBox from "./SuggestBox.view.svelte";
  import { MySuggestions } from "./my-suggestions.svelte.js";

  const mine = new MySuggestions();

  onMount(() => {
    void mine.load();
  });
</script>

<SuggestBox
  items={mine.items}
  loading={mine.loading}
  failure={mine.failure}
  sending={mine.sending}
  error={mine.error}
  sent={mine.sent}
  onSend={(draft) => mine.send(draft)}
  onEdit={() => mine.edit()}
  onRetry={() => mine.load()}
/>
