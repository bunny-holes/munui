import { aiApi, aiIconUrl, clientHeader } from "../lib/ai-set.util.js";
import type { AiIdeas, AiQuota, AiSet, AiSetDraft, AiStyle } from "../model/types.js";

/** 실패 응답의 `{ error }`를 꺼낸다. 없으면 상태 코드로 알린다. */
async function failure(response: Response, fallback: string): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { error?: unknown } | null;
  const message = typeof body?.error === "string" ? body.error : `${fallback} (${response.status})`;
  return new Error(message);
}

const jsonHeaders = { "Content-Type": "application/json", Accept: "application/json" };

/** 주제로 아이콘 이름 8개를 제안받는다. 주제가 안전 검사에 걸리면 그 까닭을 담은 Error를 던진다. */
export async function fetchIdeas(topic: string, fetcher: typeof fetch = fetch): Promise<AiIdeas> {
  const response = await fetcher(`${aiApi}/ideas`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ topic }),
  });
  if (!response.ok) throw await failure(response, "이름을 받지 못했습니다.");
  return (await response.json()) as AiIdeas;
}

/** 오늘 더 만들 수 있는 세트 수. */
export async function fetchAiQuota(fetcher: typeof fetch = fetch): Promise<AiQuota> {
  const response = await fetcher(`${aiApi}/quota`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw await failure(response, "남은 수를 받지 못했습니다.");
  return (await response.json()) as AiQuota;
}

/** 세트를 연다(하루 한도를 하나 쓴다). 그림은 칸마다 drawAiIcon으로 받는다. */
export async function createAiSet(
  draft: AiSetDraft,
  client: string,
  fetcher: typeof fetch = fetch,
): Promise<AiSet> {
  const response = await fetcher(`${aiApi}/sets`, {
    method: "POST",
    headers: { ...jsonHeaders, [clientHeader]: client },
    body: JSON.stringify(draft),
  });
  if (!response.ok) throw await failure(response, "세트를 만들지 못했습니다.");
  return (await response.json()) as AiSet;
}

/** 세트 정보. 열쇠를 주면 내가 만든 세트인지(mine)도 온다. */
export async function fetchAiSet(
  id: string,
  client: string | null = null,
  fetcher: typeof fetch = fetch,
): Promise<AiSet> {
  const response = await fetcher(`${aiApi}/sets/${id}`, {
    headers: { Accept: "application/json", ...(client ? { [clientHeader]: client } : {}) },
  });
  if (!response.ok) throw await failure(response, "세트를 받지 못했습니다.");
  return (await response.json()) as AiSet;
}

/** 칸 하나를 그림 모델로 그려 원본 PNG를 받는다. 이미 그린 칸이면 그때 그린 것이 다시 온다. 만든 사람만 부른다. */
export async function drawAiIcon(
  id: string,
  index: number,
  client: string,
  fetcher: typeof fetch = fetch,
): Promise<Blob> {
  const response = await fetcher(aiIconUrl(id, index), {
    method: "POST",
    headers: { [clientHeader]: client },
  });
  if (!response.ok) throw await failure(response, "그림을 받지 못했습니다.");
  return response.blob();
}

/** 다듬은 그림을 올린다. 단색은 SVG 글, 컬러는 PNG다. 한 칸에 한 번만 올린다. */
export async function uploadAiIcon(
  id: string,
  index: number,
  style: AiStyle,
  body: string | Blob,
  client: string,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const response = await fetcher(aiIconUrl(id, index), {
    method: "PUT",
    headers: {
      "Content-Type": style === "glyph" ? "image/svg+xml" : "image/png",
      [clientHeader]: client,
    },
    body,
  });
  if (!response.ok) throw await failure(response, "그림을 올리지 못했습니다.");
}

/** 다듬은 단색 그림(SVG 글). */
export async function fetchAiGlyph(
  id: string,
  index: number,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  const response = await fetcher(aiIconUrl(id, index));
  if (!response.ok) throw await failure(response, "그림을 받지 못했습니다.");
  return response.text();
}

/** 다듬은 컬러 그림(PNG). */
export async function fetchAiPicture(
  id: string,
  index: number,
  fetcher: typeof fetch = fetch,
): Promise<Blob> {
  const response = await fetcher(aiIconUrl(id, index));
  if (!response.ok) throw await failure(response, "그림을 받지 못했습니다.");
  return response.blob();
}

/** 공유 세트를 신고한다. */
export async function reportAiSet(
  id: string,
  reason: string,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const response = await fetcher(`${aiApi}/sets/${id}/report`, {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({ reason }),
  });
  if (!response.ok) throw await failure(response, "신고하지 못했습니다.");
}
