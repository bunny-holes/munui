import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import { pageCursor, suggestionInput } from "./schemas.js";

describe("건의 입력", () => {
  it("앞뒤 공백을 지우고, 빈 이름은 null이다", () => {
    const clean = { body: "좋아요", name: null, visibility: "private" };
    expect(
      v.parse(suggestionInput, { body: "\n 좋아요 \n", name: "  ", visibility: "private" }),
    ).toEqual(clean);
    expect(v.parse(suggestionInput, { body: "좋아요", visibility: "private" })).toEqual(clean);
  });

  it.each([
    [{ body: " ", visibility: "public" }, "body_empty"],
    [{ body: "좋아요", name: 3, visibility: "public" }, "name_unreadable"],
    [{ body: "좋아요", visibility: "x" }, "visibility_invalid"],
  ])("틀리면 오류 코드를 준다 %#", (input, code) => {
    expect(v.safeParse(suggestionInput, input).issues?.[0].message).toBe(code);
  });

  it.each([
    [null, null],
    ["", null],
    ["0", null],
    ["-3", null],
    ["1.5", null],
    ["12abc", null],
    ["42", 42],
  ])("before %j → %j", (value, cursor) => {
    expect(v.parse(pageCursor, value)).toBe(cursor);
  });
});
