import { describe, expect, it } from "vite-plus/test";
import { aiSetIdOf, cleanGlyphSvg, pngSize } from "./ai-set.util.js";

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
