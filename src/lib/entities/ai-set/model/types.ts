/**
 * AI 세트의 그림 갈래. glyph(단색)는 작업창이 SVG로 바꿔 다른 세트처럼 색과 배경을 입히고, color(컬러)는 흰 바탕만
 * 지운 PNG를 제 색 그대로 넣는다.
 */
export type AiStyle = "glyph" | "color";

/** 만들기에 보내는 것. Worker(`POST /api/ai/sets`)가 받는 JSON이다. 이름 8개는 Worker가 주제로 정한다. */
export interface AiSetDraft {
  topic: string;
  style: AiStyle;
}

/** 세트 하나. 공유 주소(/s/<id>)를 아는 사람은 누구나 본다. */
export interface AiSet {
  id: string;
  topic: string;
  style: AiStyle;
  names: string[];
  /** 칸마다 다듬은 그림이 올라왔는지. 만드는 중에 그만두면 false인 칸이 남는다. */
  ready: boolean[];
  /** 칸마다 그림의 판. 칸을 다시 그리면 오른다. 그림 주소에 붙여 예전 그림이 캐시에서 나오지 않게 한다. */
  versions: number[];
  /** ISO 8601(UTC). */
  createdAt: string;
  /** 이 작업창(열쇠)이 만든 세트면 true. 만든 사람만 남은 칸을 마저 만든다. */
  mine: boolean;
}

/**
 * 오늘 더 그릴 수 있는 그림 장수(`GET /api/ai/quota`). 세트 하나, 찾기의 AI 안 묶음, 칸 다시 그리기가 모두 그림 장수로
 * 센다. `costs`는 일마다 쓰는 장수다(Worker의 ai-quota.ts가 정한다).
 */
export interface AiQuota {
  left: number;
  limit: number;
  costs: { set: number; sketch: number; redraw: number };
}

/** 칸 하나를 다시 그린 원본(`POST …/icons/<n>/redraw`)과 그 칸의 새 판. */
export interface AiRedraw {
  png: Blob;
  version: number;
}

/**
 * 찾기 탭의 "AI로 그리기"(`POST /api/ai/sketches`)가 한 줄씩 흘려보내는 소식(NDJSON). 먼저 plan이 오고, 그림은 끝나는
 * 대로 하나씩 picture나 failed로 온다. 마지막은 done이다. 그림은 서버에 남지 않는다.
 */
export type AiSketchEvent =
  | { type: "plan"; subject: string; count: number; left: number }
  | { type: "picture"; index: number; png: string }
  | { type: "failed"; index: number; code: string }
  | { type: "done"; left: number };

/** 작업창이 기억하는 AI 세트(만든 것과 공유 주소로 더한 것). 새것부터다. */
export interface SavedAiSet {
  id: string;
  topic: string;
  style: AiStyle;
}
