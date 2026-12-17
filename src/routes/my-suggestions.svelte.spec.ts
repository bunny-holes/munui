import { describe, expect, it, vi } from "vite-plus/test";
import type { MySuggestion, SentSuggestion } from "#lib/entities/suggestion/index.js";
import { MySuggestions, type MySuggestionApi } from "./my-suggestions.svelte.js";

const item = (
  id: number,
  body: string,
  visibility: "public" | "private" = "private",
): MySuggestion => ({
  id,
  body,
  name: null,
  createdAt: "2026-12-16T00:00:00Z",
  answer: null,
  answeredAt: null,
  visibility,
});

function api(items: MySuggestion[], sent?: SentSuggestion | Error) {
  return {
    client: vi.fn(() => "8f14e45f-ceea-467a-9c2b-1e1d2a3b4c5d"),
    mine: vi.fn(async () => ({ items })),
    send: vi.fn(async (): Promise<SentSuggestion> => {
      if (sent instanceof Error) throw sent;
      return sent ?? { visibility: "private", suggestion: null, mine: item(9, "새 건의") };
    }),
  } satisfies MySuggestionApi;
}

describe("MySuggestions", () => {
  it("작업창 열쇠로 내 건의를 받는다", async () => {
    const fake = api([item(1, "예전 건의")]);
    const mine = new MySuggestions(fake);
    await mine.load();
    expect(fake.mine).toHaveBeenCalledWith("8f14e45f-ceea-467a-9c2b-1e1d2a3b4c5d");
    expect(mine.items?.map((entry) => entry.body)).toEqual(["예전 건의"]);
  });

  it("보낸 비공개 건의도 열쇠와 함께 보내고 내 건의 맨 위에 올린다", async () => {
    const fake = api([item(1, "예전 건의")]);
    const mine = new MySuggestions(fake);
    await mine.load();
    const draft = { body: "새 건의", name: "", visibility: "private" as const };
    expect(await mine.send(draft)).toBe(true);
    expect(fake.send).toHaveBeenCalledWith(draft, "8f14e45f-ceea-467a-9c2b-1e1d2a3b4c5d");
    expect(mine.items?.map((entry) => entry.body)).toEqual(["새 건의", "예전 건의"]);
    expect(mine.sent).toBe("private");
  });

  it("받거나 보내지 못하면 까닭을 둔다", async () => {
    const fake = api([], new Error("잠시 뒤에 다시 보내 주세요."));
    fake.mine.mockRejectedValueOnce(new Error("내 건의를 받지 못했습니다. (500)"));
    const mine = new MySuggestions(fake);
    await mine.load();
    expect(mine.failure).toBe("내 건의를 받지 못했습니다. (500)");
    expect(await mine.send({ body: "a", name: "", visibility: "public" })).toBe(false);
    expect(mine.error).toBe("잠시 뒤에 다시 보내 주세요.");
  });
});
