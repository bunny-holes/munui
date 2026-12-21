import { problem, type Problem } from "../../../shared/i18n/lib/problem.util.js";
import type { AiSetDraft, AiStyle } from "../model/types.js";

/** 세트 하나의 아이콘 수. */
export const aiSetSize = 8;

/** 찾기 탭의 "AI로 그리기"가 검색어 하나로 한 번에 그리는 안의 수. seed만 다르다. */
export const aiSketchSize = 4;

/** 글자 수 한도. 화면의 maxlength와 Worker의 검사, D1의 CHECK가 같은 값을 쓴다. */
export const aiLimits = { topic: 40, name: 24, reason: 200 } as const;

/** 그림 모델이 그리는 크기(px). 정사각형이다. */
export const aiImageSize = 512;

export const aiStyles: readonly AiStyle[] = ["glyph", "color"];

/** 작업창 열쇠를 싣는 요청 헤더. 건의와 같은 열쇠(`munui:client`)를 쓴다. 만든 사람만 남은 칸을 그리고 올린다. */
export const clientHeader = "X-Munui-Client";

/** AI 세트 API의 뿌리. 화면과 같은 곳에 있다. */
export const aiApi = "/api/ai";

/** 검사 결과. 틀리면 보일 까닭(한국어 문구와 오류 코드)을 준다. Worker는 그대로 오류 응답으로 낸다. */
export type Checked<T> = { ok: true; value: T } | ({ ok: false } & Problem);

const refuse = (...args: Parameters<typeof problem>): { ok: false } & Problem => ({
  ok: false,
  ...problem(...args),
});

/** 주제를 읽는다. 앞뒤 공백과 겹친 공백을 지우고, 틀리면 보일 까닭을 준다. */
export function checkTopic(input: unknown): Checked<string> {
  if (typeof input !== "string" || !input.trim()) return refuse("topic_empty");
  const topic = input.trim().replace(/\s+/g, " ");
  if (topic.length > aiLimits.topic) return refuse("topic_too_long", { max: aiLimits.topic });
  return { ok: true, value: topic };
}

/** 아이콘 이름 하나를 읽는다(칸 이름을 바꿔 다시 그릴 때). */
export function checkName(input: unknown): Checked<string> {
  if (typeof input !== "string" || !input.trim()) return refuse("name_empty");
  const name = input.trim().replace(/\s+/g, " ");
  if (name.length > aiLimits.name) return refuse("name_too_long", { max: aiLimits.name });
  return { ok: true, value: name };
}

/** 그림 갈래를 읽는다. */
export function checkStyle(input: unknown): Checked<AiStyle> {
  return aiStyles.includes(input as AiStyle)
    ? { ok: true, value: input as AiStyle }
    : refuse("style_invalid");
}

/** 만들기 요청을 읽는다: 주제와 갈래뿐이다. 이름은 Worker가 주제로 정한다. */
export function checkAiDraft(input: unknown): Checked<AiSetDraft> {
  if (typeof input !== "object" || input === null) return refuse("request_unreadable");
  const { topic, style } = input as Partial<Record<keyof AiSetDraft, unknown>>;
  const checked = checkTopic(topic);
  if (!checked.ok) return checked;
  const styled = checkStyle(style);
  if (!styled.ok) return styled;
  return { ok: true, value: { topic: checked.value, style: styled.value } };
}

/** 세트 id: 숫자와 영문 12자. */
export function isAiSetId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9A-Za-z]{12}$/.test(value);
}

/** 붙여 넣은 공유 주소(`https://…/s/<id>`)나 id에서 세트 id를 꺼낸다. 못 꺼내면 null. */
export function aiSetIdOf(text: string): string | null {
  const trimmed = text.trim();
  if (isAiSetId(trimmed)) return trimmed;
  const match = /\/s\/([0-9A-Za-z]{12})(?:[/?#]|$)/.exec(trimmed);
  return match ? match[1] : null;
}

/** 세트의 공유 주소. */
export function aiShareUrl(origin: string, id: string): string {
  return `${origin}/s/${id}`;
}

/** 칸 하나의 다듬은 그림 주소. 단색은 SVG, 컬러는 PNG가 온다. 다시 그린 칸은 판(`?v=`)을 붙여 캐시를 피한다. */
export function aiIconUrl(id: string, index: number, version = 0): string {
  const url = `${aiApi}/sets/${id}/icons/${index}`;
  return version > 0 ? `${url}?v=${version}` : url;
}

/** 패스 데이터에 들어갈 수 있는 글자: 명령, 수, 구분. 다른 것이 있으면 받지 않는다. */
const pathData = /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]+$/;
const viewBoxValue = /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/;

/** 단색 SVG의 크기 한도(바이트). 작업창이 만든 것은 보통 1~5KB다. */
export const maxGlyphBytes = 64 * 1024;
/** 컬러 PNG의 크기 한도(바이트). */
export const maxColorBytes = 512 * 1024;

/**
 * 단색 SVG를 저장할 모양으로 다시 쓴다: `viewBox`와 `<path d>`만 남기고 다른 것은 모두 버린다. 그래서 스크립트,
 * 바깥 그림, 스타일, 글자가 들어갈 자리가 없다. 색은 넣을 때 입히므로 패스에 채움을 두지 않는다. 모양이 맞지 않으면
 * null. 작업창이 만든 SVG도, Worker가 받은 SVG도 이것을 거친다.
 */
export function cleanGlyphSvg(svg: string): string | null {
  if (svg.length > maxGlyphBytes) return null;
  const root = /^\s*(?:<\?xml[^>]*\?>\s*)?<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/i.exec(svg);
  if (!root) return null;
  const viewBox = /\sviewBox="([^"]+)"/
    .exec(root[1])?.[1]
    .trim()
    .replace(/[\s,]+/g, " ");
  if (!viewBox || !viewBoxValue.test(viewBox)) return null;
  const paths: string[] = [];
  // 패스 말고는 공백만 있어야 한다.
  const rest = root[2].replace(/<path\b[^>]*?\sd="([^"]*)"[^>]*\/>/g, (_, d: string) => {
    paths.push(d.trim().replace(/\s+/g, " "));
    return "";
  });
  if (rest.trim() || paths.length === 0 || paths.length > 400) return null;
  if (!paths.every((d) => d && pathData.test(d))) return null;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">`,
    ...paths.map((d) => `<path d="${d}"/>`),
    "</svg>",
  ].join("");
}

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** PNG의 가로·세로. PNG가 아니면 null. 머리(IHDR)만 읽는다. */
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24 || pngSignature.some((byte, index) => bytes[index] !== byte)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (String.fromCharCode(...bytes.subarray(12, 16)) !== "IHDR") return null;
  return { width: view.getUint32(16), height: view.getUint32(20) };
}
