/** 공개 건의는 건의 페이지의 목록에서 누구나 보고, 비공개 건의는 운영자만 본다. */
export type Visibility = "public" | "private";

/** 보내는 건의. Worker(`POST /api/suggestions`)가 받는 JSON이다. */
export interface SuggestionDraft {
  body: string;
  /** 비우면 이름 없이 올라간다. */
  name: string;
  visibility: Visibility;
}

/** 목록에 보이는 공개 건의 하나. */
export interface Suggestion {
  id: number;
  body: string;
  name: string | null;
  /** ISO 8601(UTC). */
  createdAt: string;
  /** 운영자의 답. 아직 없으면 null. */
  answer: string | null;
  answeredAt: string | null;
}

/** `GET /api/suggestions`가 주는 한 쪽. 새것부터다. */
export interface SuggestionPage {
  items: Suggestion[];
  /** 더 오래된 쪽을 받을 때 `before`로 넘길 값. 끝이면 null. */
  next: number | null;
}

/** 내가 보낸 건의 하나. 공개·비공개 모두 나에게는 보인다. */
export interface MySuggestion extends Suggestion {
  visibility: Visibility;
}

/**
 * 보낸 뒤 받는 것. 공개 건의면 목록 맨 위에 올릴 건의가 오고, 비공개면 null이다. mine은 보낸 사람의 "내 건의"
 * 맨 위에 올릴 것으로, 작업창 열쇠를 함께 보냈을 때만 온다.
 */
export interface SentSuggestion {
  visibility: Visibility;
  suggestion: Suggestion | null;
  mine: MySuggestion | null;
}

/** `GET /api/suggestions/mine`이 주는 내 건의. 새것부터다. */
export interface MySuggestionList {
  items: MySuggestion[];
}
