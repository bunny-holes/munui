import { describe, expect, it } from "vite-plus/test";
import * as v from "valibot";
import { pageCursor, redrawInput, setInput, suggestionInput } from "./schemas.js";

const codeOf = (schema: v.GenericSchema, input: unknown) =>
  v.safeParse(schema, input).issues?.[0].message;

describe("AI 세트 입력", () => {
  it("공백을 다듬고 주제와 갈래만 남긴다", () => {
    expect(v.parse(setInput, { topic: "  커피   가게 ", names: ["무시"], style: "color" })).toEqual(
      {
        topic: "커피 가게",
        style: "color",
      },
    );
    expect(v.parse(redrawInput, { name: "  텀블러   컵 " })).toEqual({ name: "텀블러 컵" });
    expect(v.parse(redrawInput, {})).toEqual({});
  });

  it.each([
    [setInput, { topic: " ", style: "glyph" }, "topic_empty"],
    [setInput, { topic: "가".repeat(41), style: "glyph" }, "topic_too_long"],
    [setInput, { topic: "커피", style: "photo" }, "style_invalid"],
    [redrawInput, { name: " " }, "name_empty"],
    [redrawInput, { name: "가".repeat(25) }, "name_too_long"],
    [suggestionInput, { body: " ", visibility: "public" }, "body_empty"],
    [suggestionInput, { body: "좋아요", name: 3, visibility: "public" }, "name_unreadable"],
    [suggestionInput, { body: "좋아요", visibility: "x" }, "visibility_invalid"],
  ])("틀리면 오류 코드를 준다 %#", (schema, input, code) => {
    expect(codeOf(schema, input)).toBe(code);
  });
});

describe("건의 입력", () => {
  it("앞뒤 공백을 지우고, 빈 이름은 null이다", () => {
    const clean = { body: "좋아요", name: null, visibility: "private" };
    expect(
      v.parse(suggestionInput, { body: "\n 좋아요 \n", name: "  ", visibility: "private" }),
    ).toEqual(clean);
    expect(v.parse(suggestionInput, { body: "좋아요", visibility: "private" })).toEqual(clean);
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
