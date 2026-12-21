<!-- @component 공유 세트 배선: 주소의 id로 세트를 받아 SharedSet 화면에 잇고, 복사와 신고, 작업창 목록에 넣기를 맡는다. -->
<script lang="ts">
  import { onMount } from "svelte";
  import {
    fetchAiGlyph,
    fetchAiSet,
    isAiSetId,
    reportAiSet,
    saveAiSet,
    type AiSet,
  } from "#lib/entities/ai-set/index.js";
  import { clientKey } from "#lib/entities/suggestion/index.js";
  import SharedSetView from "./SharedSet.view.svelte";

  type Props = { id: string | null };
  let { id }: Props = $props();

  let set = $state<AiSet | null>(null);
  let failure = $state<string | null>(null);
  let saved = $state(false);
  let reported = $state(false);
  let copied = $state<number | null>(null);
  let error = $state<string | null>(null);

  const reason = (caught: unknown, fallback: string) =>
    caught instanceof Error && caught.message ? caught.message : fallback;

  onMount(() => {
    if (!isAiSetId(id)) {
      failure = "공유 주소가 틀렸습니다.";
      return;
    }
    fetchAiSet(id, clientKey()).then(
      (loaded) => (set = loaded),
      (caught: unknown) => (failure = reason(caught, "세트를 받지 못했습니다.")),
    );
  });

  async function copy(index: number): Promise<void> {
    if (!set) return;
    error = null;
    try {
      await navigator.clipboard.writeText(await fetchAiGlyph(set.id, index));
      copied = index;
      setTimeout(() => (copied = null), 1200);
    } catch (caught) {
      error = reason(caught, "복사하지 못했습니다.");
    }
  }

  function save(): void {
    if (!set) return;
    saveAiSet({ id: set.id, topic: set.topic, style: set.style });
    saved = true;
  }

  async function report(text: string): Promise<void> {
    if (!set) return;
    error = null;
    try {
      await reportAiSet(set.id, text);
      reported = true;
    } catch (caught) {
      error = reason(caught, "신고하지 못했습니다.");
    }
  }
</script>

<SharedSetView
  {set}
  {failure}
  {saved}
  {reported}
  {copied}
  {error}
  shareUrl={set ? `${location.origin}/s/${set.id}` : ""}
  onCopy={copy}
  onSave={save}
  onReport={report}
/>
