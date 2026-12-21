import type ko from "../messages/ko.js";

/** 화면 글의 키. 한국어 원본(messages/ko.ts)이 정한다. */
export type MessageKey = keyof typeof ko;

/**
 * 한 언어의 화면 글 전부. 모든 키에 더해, 세트 정의에서 오는 이름을 바꿔 끼우는 키(`setTitle.<세트>`,
 * `choice.<설정>.<값>`)를 더 둘 수 있다.
 */
export type Messages = Record<MessageKey, string> & Record<string, string>;

/** 일부만 옮긴 언어. 빠진 키는 영어로 떨어진다. */
export type PartialMessages = Partial<Record<MessageKey, string>> & Record<string, string>;
