import { apiErrorOf, t, type MessageKey } from "../../../shared/i18n/index.js";
import { aiApi, aiIconUrl, clientHeader } from "../lib/ai-set.util.js";
import type {
  AiQuota,
  AiRedraw,
  AiSet,
  AiSetDraft,
  AiSketchEvent,
  AiStyle,
} from "../model/types.js";

/** 실패 응답을 ApiError로. Worker가 준 오류 코드가 있으면 화면이 지금 언어로 옮긴다. */
const failure = (response: Response, fallback: MessageKey) => apiErrorOf(response, t(fallback));

const jsonHeaders = { "Content-Type": "application/json", Accept: "application/json" };

/** 오늘 더 그릴 수 있는 그림 장수와 일마다 쓰는 장수. */
export async function fetchAiQuota(fetcher: typeof fetch = fetch): Promise<AiQuota> {
  const response = await fetcher(`${aiApi}/quota`, { headers: { Accept: "application/json" } });
  if (!response.ok) throw await failure(response, "ai.fail.quota");
  return (await response.json()) as AiQuota;
}

/**
 * 주제로 세트를 연다(그림 8장 몫을 쓴다). 이름 8개는 Worker가 정해 세트에 담아 준다. 그림은 칸마다 drawAiIcon으로
 * 받는다.
 */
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
  if (!response.ok) throw await failure(response, "ai.fail.create");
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
  if (!response.ok) throw await failure(response, "ai.fail.open");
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
  if (!response.ok) throw await failure(response, "ai.fail.picture");
  return response.blob();
}

/**
 * 칸 하나를 새 seed로 다시 그려 원본 PNG와 새 판을 받는다. 그림 1장 몫을 쓴다. `name`을 주면 칸 이름을 바꿔 그
 * 이름으로 그린다. 받은 원본은 다듬어 다시 올린다(uploadAiIcon). 만든 사람만 부른다.
 */
export async function redrawAiIcon(
  id: string,
  index: number,
  client: string,
  name: string | null = null,
  fetcher: typeof fetch = fetch,
): Promise<AiRedraw> {
  const response = await fetcher(`${aiIconUrl(id, index)}/redraw`, {
    method: "POST",
    headers:
      name === null ? { [clientHeader]: client } : { ...jsonHeaders, [clientHeader]: client },
    body: name === null ? undefined : JSON.stringify({ name }),
  });
  if (!response.ok) throw await failure(response, "aiRedraw.fail");
  return {
    png: await response.blob(),
    version: Number(response.headers.get("X-Munui-Version")) || 0,
  };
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
  if (!response.ok) throw await failure(response, "ai.fail.upload");
}

/** 다듬은 단색 그림(SVG 글). `version`은 칸의 판이다. */
export async function fetchAiGlyph(
  id: string,
  index: number,
  version = 0,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  const response = await fetcher(aiIconUrl(id, index, version));
  if (!response.ok) throw await failure(response, "ai.fail.picture");
  return response.text();
}

/** 다듬은 컬러 그림(PNG). `version`은 칸의 판이다. */
export async function fetchAiPicture(
  id: string,
  index: number,
  version = 0,
  fetcher: typeof fetch = fetch,
): Promise<Blob> {
  const response = await fetcher(aiIconUrl(id, index, version));
  if (!response.ok) throw await failure(response, "ai.fail.picture");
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
  if (!response.ok) throw await failure(response, "ai.fail.report");
}

/** base64 PNG(머리 없이)를 Blob으로. */
export function pngOfBase64(base64: string): Blob {
  return new Blob([Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))], {
    type: "image/png",
  });
}

/**
 * 찾기 탭의 "AI로 그리기": 검색어 하나로 안 4개를 그린다(그림 4장 몫). Worker가 한 줄씩 흘려보내는 소식을 오는 대로
 * `onEvent`에 넘기고, 답이 끝나면 돌아온다. 시작 전에 거절되면(한도, 안전 검사) 까닭을 담은 ApiError를 던진다.
 */
export async function drawSketches(
  query: string,
  style: AiStyle,
  onEvent: (event: AiSketchEvent) => void,
  fetcher: typeof fetch = fetch,
): Promise<void> {
  const response = await fetcher(`${aiApi}/sketches`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
    body: JSON.stringify({ query, style }),
  });
  if (!response.ok || !response.body) throw await failure(response, "aiSketch.fail");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  const flush = (all: boolean) => {
    const lines = buffer.split("\n");
    buffer = all ? "" : (lines.pop() ?? "");
    for (const line of lines) if (line.trim()) onEvent(JSON.parse(line) as AiSketchEvent);
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    flush(false);
  }
  flush(true);
}
