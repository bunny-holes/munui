/**
 * AI 세트의 그림 갈래. glyph(단색)는 작업창이 SVG로 바꿔 다른 세트처럼 색과 배경을 입히고, color(컬러)는 흰 바탕만
 * 지운 PNG를 제 색 그대로 넣는다.
 */
export type AiStyle = "glyph" | "color";

/** 만들기에 보내는 것. Worker(`POST /api/ai/sets`)가 받는 JSON이다. */
export interface AiSetDraft {
  topic: string;
  /** 아이콘 이름 8개. 이름 제안을 사용자가 고친 것이다. */
  names: string[];
  style: AiStyle;
}

/** 이름 제안(`POST /api/ai/ideas`)이 주는 것. */
export interface AiIdeas {
  names: string[];
}

/** 세트 하나. 공유 주소(/s/<id>)를 아는 사람은 누구나 본다. */
export interface AiSet {
  id: string;
  topic: string;
  style: AiStyle;
  names: string[];
  /** 칸마다 다듬은 그림이 올라왔는지. 만드는 중에 그만두면 false인 칸이 남는다. */
  ready: boolean[];
  /** ISO 8601(UTC). */
  createdAt: string;
  /** 이 작업창(열쇠)이 만든 세트면 true. 만든 사람만 남은 칸을 마저 만든다. */
  mine: boolean;
}

/** 오늘 더 만들 수 있는 세트 수(`GET /api/ai/quota`). */
export interface AiQuota {
  left: number;
  limit: number;
}

/** 작업창이 기억하는 AI 세트(만든 것과 공유 주소로 더한 것). 새것부터다. */
export interface SavedAiSet {
  id: string;
  topic: string;
  style: AiStyle;
}
