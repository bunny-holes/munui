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
  import { t, tError } from "#lib/shared/i18n/index.js";
  import SharedSetView from "./SharedSet.view.svelte";

  type Props = { id: string | null };
  let { id }: Props = $props();

  let set = $state<AiSet | null>(null);
  let failure = $state<string | null>(null);
  let saved = $state(false);
  let reported = $state(false);
  let copied = $state<number | null>(null);
  let error = $state<string | null>(null);

  onMount(() => {
    if (!isAiSetId(id)) {
      failure = t("shared.badLink");
      return;
    }
    fetchAiSet(id, clientKey()).then(
      (loaded) => (set = loaded),
      (caught: unknown) => (failure = tError(caught, "ai.fail.open")),
    );
  });

  async function copy(index: number): Promise<void> {
    if (!set) return;
    error = null;
    try {
      await navigator.clipboard.writeText(await fetchAiGlyph(set.id, index, set.versions[index]));
      copied = index;
      setTimeout(() => (copied = null), 1200);
    } catch (caught) {
      error = tError(caught, "shared.copyFailed");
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
      error = tError(caught, "ai.fail.report");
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
