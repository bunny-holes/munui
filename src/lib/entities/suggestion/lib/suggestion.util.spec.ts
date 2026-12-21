import { describe, expect, it } from "vite-plus/test";
import { checkDraft, pageCursor } from "./suggestion.util.js";

describe("checkDraft", () => {
  it("앞뒤 공백을 지우고, 빈 이름은 null이다", () => {
    expect(checkDraft({ body: "\n 좋아요 \n", name: "  ", visibility: "private" })).toEqual({
      ok: true,
      draft: { body: "좋아요", name: null, visibility: "private" },
    });
    expect(checkDraft({ body: "좋아요", visibility: "public" })).toEqual({
      ok: true,
      draft: { body: "좋아요", name: null, visibility: "public" },
    });
  });

  it.each([null, "문자열", 3, []])("객체가 아니면 읽지 못한다: %j", (input) => {
    expect(checkDraft(input)).toMatchObject({ ok: false });
  });

  it("이름이 문자열이 아니면 거절한다", () => {
    expect(checkDraft({ body: "좋아요", name: 3, visibility: "public" })).toEqual({
      ok: false,
      error: "이름을 읽지 못했습니다.",
      code: "name_unreadable",
    });
  });
});

describe("pageCursor", () => {
  it.each([
    [null, null],
    ["", null],
    ["0", null],
    ["-3", null],
    ["1.5", null],
    ["12abc", null],
    ["42", 42],
  ])("%j → %j", (value, cursor) => {
    expect(pageCursor(value)).toBe(cursor);
  });
});
