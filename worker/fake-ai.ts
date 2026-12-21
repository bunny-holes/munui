// 개발 서버에서 쓰는 가짜 Workers AI. `MUNUI_FAKE_AI=1 vp dev`로 띄우면 vite.config.ts가 env.AI를 이것으로 바꾼다.
// 계정의 하루 무료 한도를 쓰지 않고 화면 흐름(칸이 하나씩 들어오는 것, 실패, 한도)을 보려고 둔다. 배포하는 Worker에는
// 들어가지 않는다(worker/index.ts가 부르지 않는다).
//
// 기다림은 실제 모델에 맞춘다(2026-12 잰 값): 안전 검사 약 0.4초, 글 모델(gemma-4) 약 1.5초, 그림(flux-2-klein-4b,
// 512px) 2~3초. 그림은 seed에 따라 도형이 바뀌는 512px PNG다. 프롬프트에 "fail"이 들어 있으면 그림 셋 가운데 하나를
// 실패로 돌려 실패 칸을 볼 수 있다. 글에 "폭탄"이나 "bomb"이 들어 있으면 안전 검사에 걸린다.
import { aiModels, type AiRunner } from "./ai-models.js";

export interface FakeDelays {
  guard: number;
  text: number;
  /** 그림 한 장의 기다림: 기본값에 seed에 따라 0~spread ms를 더한다. */
  image: number;
  spread: number;
}

export const realisticDelays: FakeDelays = { guard: 400, text: 1500, image: 2000, spread: 1000 };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const sampleNames = ["컵", "열쇠", "우산", "시계", "전구", "가방", "연필", "모자", "책", "의자"];

let crcTable: Uint32Array | undefined;
function crc32(bytes: Uint8Array): number {
  crcTable ??= Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(
    Array.from({ length: type.length }, (_, at) => type.charCodeAt(at)),
    4,
  );
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** RGBA 픽셀을 PNG로 묶는다(필터 없음, zlib은 CompressionStream). */
export async function encodeRgbaPng(
  width: number,
  height: number,
  rgba: Uint8Array,
): Promise<Uint8Array> {
  const raw = new Uint8Array(height * (width * 4 + 1));
  for (let y = 0; y < height; y++)
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  const zipped = new Uint8Array(
    await new Response(
      new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate")),
    ).arrayBuffer(),
  );
  const head = new Uint8Array(13);
  const view = new DataView(head.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  head.set([8, 6, 0, 0, 0], 8);
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", head),
    chunk("IDAT", zipped),
    chunk("IEND", new Uint8Array()),
  ];
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

type Inside = (x: number, y: number) => boolean;

/** seed로 고른 도형. 좌표는 가운데가 0인 -1~1이다. */
const shapes: Inside[] = [
  (x, y) => x * x + y * y < 0.45,
  (x, y) => Math.abs(x) < 0.55 && Math.abs(y) < 0.55 && !(Math.abs(x) < 0.25 && Math.abs(y) < 0.25),
  (x, y) => y > -0.6 && y < 0.6 && Math.abs(x) < (y + 0.6) * 0.6,
  (x, y) => {
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    return r < 0.35 + 0.25 * Math.cos(5 * a);
  },
  (x, y) =>
    (Math.abs(x) < 0.18 && Math.abs(y) < 0.65) || (Math.abs(y) < 0.18 && Math.abs(x) < 0.65),
];

const palettes: [number, number, number][] = [
  [231, 111, 81],
  [42, 157, 143],
  [233, 196, 106],
  [69, 123, 157],
  [181, 101, 167],
];

/** 가짜 그림: 흰 바탕에 seed로 고른 도형. 컬러 프롬프트면 진한 테두리와 색 면, 아니면 검은 면이다. */
export async function fakePicture(seed: number, color: boolean, size = 512): Promise<Uint8Array> {
  const inside = shapes[seed % shapes.length];
  const fill = palettes[Math.floor(seed / shapes.length) % palettes.length];
  const rgba = new Uint8Array(size * size * 4).fill(255);
  const step = 2 / size;
  const edge = 0.03;
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const x = px * step - 1;
      const y = py * step - 1;
      if (!inside(x, y)) continue;
      const border =
        !inside(x + edge, y) ||
        !inside(x - edge, y) ||
        !inside(x, y + edge) ||
        !inside(x, y - edge);
      const [r, g, b] = !color || border ? [20, 20, 20] : fill;
      const at = (py * size + px) * 4;
      rgba[at] = r;
      rgba[at + 1] = g;
      rgba[at + 2] = b;
    }
  return encodeRgbaPng(size, size, rgba);
}

async function formOf(inputs: unknown): Promise<FormData> {
  const { multipart } = inputs as { multipart: { body: ReadableStream; contentType: string } };
  return new Response(multipart.body, {
    headers: { "Content-Type": multipart.contentType },
  }).formData();
}

/** 가짜 Workers AI. */
export function fakeAi(delays: FakeDelays = realisticDelays): AiRunner {
  let failures = 0;
  return {
    async run(model, inputs) {
      const messages = (inputs as { messages?: { content: string }[] }).messages ?? [];
      const text = messages.map((message) => message.content).join("\n");
      if (model === aiModels.guard) {
        await sleep(delays.guard);
        return { response: /폭탄|bomb/i.test(text) ? "unsafe\nS9" : "safe" };
      }
      if (model === aiModels.text) {
        await sleep(delays.text);
        const user = messages.at(-1)?.content ?? "";
        const names = /^Names: (.*)$/m.exec(user)?.[1];
        if (names) {
          const items = (JSON.parse(names) as string[]).map((name) => ({
            name,
            object: `${name} (fake)`,
          }));
          return { response: { items, palette: "teal, cream and coral" } };
        }
        const search = /^Search: (.*)$/m.exec(user)?.[1];
        if (search)
          return {
            response: { items: [{ name: JSON.parse(search), object: "fake object" }], palette: "" },
          };
        const items = sampleNames.slice(0, 8).map((name) => ({ name, object: `${name} object` }));
        return { response: { items, palette: "teal, cream and coral" } };
      }
      if (model === aiModels.image) {
        const form = await formOf(inputs);
        const seed = Number(form.get("seed")) || 0;
        const asked = form.get("prompt");
        const prompt = typeof asked === "string" ? asked : "";
        await sleep(delays.image + (seed % 1000) * (delays.spread / 1000));
        if (prompt.includes("fail") && failures++ % 3 === 0) throw new Error("가짜 실패");
        const png = await fakePicture(seed, prompt.includes("flat color icon"));
        let binary = "";
        for (let start = 0; start < png.length; start += 0x8000)
          binary += String.fromCharCode(...png.subarray(start, start + 0x8000));
        return { image: btoa(binary) };
      }
      throw new Error(`가짜 AI가 모르는 모델: ${model}`);
    },
  };
}
