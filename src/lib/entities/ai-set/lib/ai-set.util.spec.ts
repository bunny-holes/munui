import { describe, expect, it } from "vite-plus/test";
import {
  aiSetIdOf,
  checkAiDraft,
  checkName,
  checkTopic,
  cleanGlyphSvg,
  pngSize,
} from "./ai-set.util.js";

describe("checkTopic, checkAiDraft", () => {
  it("공백을 다듬고 한도를 본다", () => {
    expect(checkTopic("  커피   가게 ")).toEqual({ ok: true, value: "커피 가게" });
    expect(checkTopic("")).toMatchObject({ ok: false });
    expect(checkTopic("가".repeat(41))).toEqual({
      ok: false,
      error: "주제는 40자까지입니다.",
      code: "topic_too_long",
      params: { max: 40 },
    });
  });

  it("만들기는 주제와 갈래만 받는다(이름은 Worker가 정한다)", () => {
    const draft = checkAiDraft({ topic: " 커피 ", names: ["무시"], style: "color" });
    expect(draft).toEqual({ ok: true, value: { topic: "커피", style: "color" } });
    expect(checkAiDraft({ topic: "커피", style: "photo" })).toMatchObject({
      ok: false,
      code: "style_invalid",
    });
    expect(checkAiDraft({ topic: " ", style: "glyph" })).toMatchObject({ code: "topic_empty" });
    expect(checkAiDraft(null)).toMatchObject({ ok: false });
  });

  it("칸 이름 하나를 다듬고 한도를 본다", () => {
    expect(checkName("  텀블러   컵 ")).toEqual({ ok: true, value: "텀블러 컵" });
    expect(checkName(" ")).toEqual({
      ok: false,
      error: "비어 있는 이름이 있습니다.",
      code: "name_empty",
    });
    expect(checkName("가".repeat(25))).toMatchObject({ ok: false, code: "name_too_long" });
  });
});

describe("aiSetIdOf", () => {
  it("공유 주소나 id에서 id를 꺼낸다", () => {
    expect(aiSetIdOf("https://munui.xiyo.dev/s/AbCdEf123456")).toBe("AbCdEf123456");
    expect(aiSetIdOf(" AbCdEf123456 ")).toBe("AbCdEf123456");
    expect(aiSetIdOf("https://munui.xiyo.dev/s/AbCdEf123456?x=1")).toBe("AbCdEf123456");
    expect(aiSetIdOf("https://munui.xiyo.dev/s/AbCdEf1234567")).toBeNull();
    expect(aiSetIdOf("커피")).toBeNull();
  });
});

describe("cleanGlyphSvg", () => {
  it("viewBox와 패스만 남겨 다시 쓴다", () => {
    const svg =
      '<?xml version="1.0"?><svg width="512" viewBox="0,0 512 512" onload="x()"><path fill="rgb(0,0,0)" stroke="red" d="M 1 2 L 3 4 Q 5 6 7 8 Z " /></svg>';
    expect(cleanGlyphSvg(svg)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M 1 2 L 3 4 Q 5 6 7 8 Z"/></svg>',
    );
  });

  it.each([
    ['<svg viewBox="0 0 1 1"><script>alert(1)</script><path d="M0 0Z"/></svg>'],
    ['<svg viewBox="0 0 1 1"><image href="https://example.com/x.png"/></svg>'],
    ['<svg viewBox="0 0 1 1"><path d="M0 0 url(#x)"/></svg>'],
    ['<svg><path d="M0 0Z"/></svg>'],
    ['<svg viewBox="0 0 1 1"></svg>'],
    ['<svg viewBox="0 0 1 1"><path d="M0 0Z"/><text>hi</text></svg>'],
    ["not svg"],
  ])("모양이 다르면 받지 않는다: %s", (svg) => {
    expect(cleanGlyphSvg(svg)).toBeNull();
  });
});

describe("pngSize", () => {
  it("PNG 머리에서 크기를 읽는다", () => {
    const bytes = new Uint8Array(24);
    bytes.set([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
    ]);
    new DataView(bytes.buffer).setUint32(16, 300);
    new DataView(bytes.buffer).setUint32(20, 200);
    expect(pngSize(bytes)).toEqual({ width: 300, height: 200 });
    expect(pngSize(new TextEncoder().encode("<svg>…</svg> not png at all"))).toBeNull();
  });
});
