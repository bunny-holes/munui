import { describe, expect, it, vi } from "vite-plus/test";
import type { SentSuggestion, Suggestion, SuggestionPage } from "#lib/entities/suggestion/index.js";
import { SuggestionBoard, type SuggestionApi } from "./suggestion-board.svelte.js";

const suggestion = (id: number, body = `건의 ${id}`): Suggestion => ({
  id,
  body,
  name: null,
  createdAt: "2026-12-16T03:00:00Z",
  answer: null,
  answeredAt: null,
});

function api(pages: SuggestionPage[], sent?: SentSuggestion | Error) {
  const list = vi.fn(async () => {
    const next = pages.shift();
    if (!next) throw new Error("건의 목록을 받지 못했습니다. (500)");
    return next;
  });
  const send = vi.fn(async (): Promise<SentSuggestion> => {
    if (sent instanceof Error) throw sent;
    return sent ?? { visibility: "private", suggestion: null, mine: null };
  });
  return { list, send } satisfies SuggestionApi;
}

const draft = { body: "흰색 아이콘", name: "", visibility: "public" } as const;

describe("SuggestionBoard", () => {
  it("첫 쪽을 받고, 더 보기는 next로 다음 쪽을 뒤에 붙인다", async () => {
    const fake = api([
      { items: [suggestion(5), suggestion(4)], next: 4 },
      { items: [suggestion(3)], next: null },
    ]);
    const board = new SuggestionBoard(fake);
    expect(board.items).toBeNull();
    await board.load();
    expect(board.items?.map((item) => item.id)).toEqual([5, 4]);
    expect(board.next).toBe(4);
    await board.more();
    expect(fake.list).toHaveBeenLastCalledWith(4);
    expect(board.items?.map((item) => item.id)).toEqual([5, 4, 3]);
    expect(board.next).toBeNull();
    await board.more();
    expect(fake.list).toHaveBeenCalledTimes(2);
  });

  it("받지 못하면 까닭을 두고, 다시 받으면 지운다", async () => {
    const board = new SuggestionBoard(api([]));
    await board.load();
    expect(board.failure).toBe("건의 목록을 받지 못했습니다. (500)");
    expect(board.loading).toBe(false);
  });

  it("공개 건의를 보내면 목록 맨 위에 올리고, 다음 쪽과 겹치면 하나만 둔다", async () => {
    const fake = api(
      [
        { items: [suggestion(2)], next: 2 },
        { items: [suggestion(1)], next: null },
      ],
      { visibility: "public", suggestion: suggestion(9, "흰색 아이콘"), mine: null },
    );
    const board = new SuggestionBoard(fake);
    await board.load();
    expect(await board.send(draft)).toBe(true);
    expect(fake.send).toHaveBeenCalledWith(draft);
    expect(board.sent).toBe("public");
    expect(board.items?.map((item) => item.id)).toEqual([9, 2]);
    await board.more();
    expect(board.items?.map((item) => item.id)).toEqual([9, 2, 1]);
  });

  it("비공개 건의는 목록에 올리지 않는다", async () => {
    const board = new SuggestionBoard(api([{ items: [suggestion(2)], next: null }]));
    await board.load();
    expect(await board.send({ ...draft, visibility: "private" })).toBe(true);
    expect(board.sent).toBe("private");
    expect(board.items?.map((item) => item.id)).toEqual([2]);
  });

  it("보내지 못하면 false와 까닭을 두고, 다시 쓰면 알림을 지운다", async () => {
    const board = new SuggestionBoard(api([], new Error("잠시 뒤에 다시 보내 주세요.")));
    expect(await board.send(draft)).toBe(false);
    expect(board.error).toBe("잠시 뒤에 다시 보내 주세요.");
    expect(board.sending).toBe(false);
    board.edit();
    expect(board.error).toBeNull();
    expect(board.sent).toBeNull();
  });

  it("까닭이 없는 실패는 인터넷 연결을 확인하라고 한다", async () => {
    const board = new SuggestionBoard(api([], new Error("")));
    await board.send(draft);
    expect(board.error).toBe("건의를 보내지 못했습니다. 인터넷 연결을 확인하세요.");
  });
});
