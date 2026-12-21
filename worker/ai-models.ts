// Workers AI 부르기: 안전 검사, 이름 제안, 그림 모델에 줄 영어 낱말, 그림. 모델 이름과 프롬프트를 여기에 모은다.
// 글 모델이 SVG를 직접 쓰게 하면 그림이 형편없어(2026-12 사전 시험) 그림은 늘 그림 모델이 그린다.
import { aiImageSize, aiLimits, aiSetSize } from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import type { AiStyle } from "../src/lib/entities/ai-set/model/types.js";

/** 쓰는 모델. 모두 Workers 무료 플랜에서 된다. */
export const aiModels = {
  guard: "@cf/meta/llama-guard-3-8b",
  text: "@cf/qwen/qwen2.5-coder-32b-instruct",
  image: "@cf/black-forest-labs/flux-2-klein-4b",
} as const;

/** env.AI에서 쓰는 것만. 시험은 이 모양의 가짜를 넣는다. */
export interface AiRunner {
  run(model: string, inputs: unknown): Promise<unknown>;
}

export function runnerOf(env: Env): AiRunner {
  return env.AI as unknown as AiRunner;
}

/** 글 모델의 답에서 글을 꺼낸다. 바인딩은 JSON으로 보이는 답을 미리 풀어 주기도 한다. */
function answerOf(result: unknown): unknown {
  const value = result as {
    response?: unknown;
    choices?: { message?: { content?: unknown } }[];
  } | null;
  return value?.response ?? value?.choices?.[0]?.message?.content ?? null;
}

/** 답에서 JSON 배열을 꺼낸다. 앞뒤 말이나 코드 울타리가 붙어 와도 읽는다. */
export function jsonArrayOf(answer: unknown): unknown[] | null {
  if (Array.isArray(answer)) return answer;
  if (typeof answer !== "string") return null;
  const start = answer.indexOf("[");
  const end = answer.lastIndexOf("]");
  if (start < 0 || end <= start) return null;
  try {
    const parsed: unknown = JSON.parse(answer.slice(start, end + 1));
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Llama Guard에 물어 안전하면 true. 답이 "unsafe"로 시작하거나 읽지 못하면 false(막는 쪽)다. */
export async function isSafe(ai: AiRunner, text: string): Promise<boolean> {
  const result = await ai.run(aiModels.guard, { messages: [{ role: "user", content: text }] });
  const answer = answerOf(result);
  const verdict = typeof answer === "string" ? answer.trim().toLowerCase() : "";
  return verdict.startsWith("safe");
}

/** 한 줄 글로 다듬는다: 제어 문자와 따옴표, 꺾쇠를 빼고 겹친 공백을 줄이고 길이를 자른다. */
function oneLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\p{Cc}"`<>]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}

/** 주제로 아이콘 이름 8개를 제안받는다. 모자라면 빈 이름으로 채워 사용자가 적게 한다. */
export async function suggestNames(ai: AiRunner, topic: string): Promise<string[]> {
  const result = await ai.run(aiModels.text, {
    messages: [
      {
        role: "system",
        content:
          "You plan icon sets. Reply with a JSON array of strings only, no explanation, no code fences.",
      },
      {
        role: "user",
        content: `Topic: "${topic}". Suggest ${aiSetSize} distinct, concrete, easy-to-draw icons for this topic. Write each name in the same language as the topic (Korean if the topic is Korean), at most 12 characters, without numbering.`,
      },
    ],
    max_tokens: 300,
  });
  const names = (jsonArrayOf(answerOf(result)) ?? [])
    .map((item) =>
      oneLine(
        typeof item === "object" && item ? (item as { name?: unknown }).name : item,
        aiLimits.name,
      ),
    )
    .filter(Boolean);
  const unique = [...new Set(names)].slice(0, aiSetSize);
  return [...unique, ...Array<string>(aiSetSize - unique.length).fill("")];
}

/**
 * 그림 모델에 줄 영어 낱말. 사용자가 고친 이름을 한 번에 옮긴다. 답을 읽지 못하거나 수가 맞지 않으면 이름을 그대로
 * 쓴다(그림 모델은 한국어도 어느 정도 읽는다).
 */
export async function toSubjects(ai: AiRunner, topic: string, names: string[]): Promise<string[]> {
  try {
    const result = await ai.run(aiModels.text, {
      messages: [
        {
          role: "system",
          content:
            "You translate icon names into short English prompts for an image model. Reply with a JSON array of strings only.",
        },
        {
          role: "user",
          content: `Icon set topic: "${topic}". For each icon name below, write a short English noun phrase (2 to 5 words) naming one concrete object to draw. Keep the same order and count (${names.length}).\n${JSON.stringify(names)}`,
        },
      ],
      max_tokens: 400,
    });
    const subjects = (jsonArrayOf(answerOf(result)) ?? []).map((item) => oneLine(item, 60));
    if (subjects.length === names.length && subjects.every(Boolean)) return subjects;
  } catch {
    // 옮기지 못하면 이름을 그대로 쓴다.
  }
  return names.map((name) => oneLine(name, 60));
}

/** 갈래마다 같은 꼬리말을 붙여, 같은 seed로 그리면 세트가 고르게 나온다. */
const styleTails: Record<AiStyle, string> = {
  glyph:
    "simple solid black glyph icon, bold flat silhouette, pure black shape on pure white background, no shading, no gradient, no text, centered, thick shapes, minimal detail, icon set style",
  color:
    "flat minimal icon, soft pastel colors, plain white background, no text, centered, consistent icon set style",
};

export function imagePrompt(subject: string, style: AiStyle): string {
  return `${subject}, ${styleTails[style]}`;
}

/** 그림 모델로 512px PNG를 그린다. 입력은 multipart form이고 답은 base64 PNG다. */
export async function drawImage(ai: AiRunner, prompt: string, seed: number): Promise<Uint8Array> {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", String(aiImageSize));
  form.append("height", String(aiImageSize));
  form.append("seed", String(seed));
  const body = new Response(form);
  const result = (await ai.run(aiModels.image, {
    multipart: { body: body.body, contentType: body.headers.get("Content-Type") },
  })) as { image?: unknown } | null;
  if (typeof result?.image !== "string") throw new Error("그림 모델이 그림을 주지 않았습니다.");
  return Uint8Array.from(atob(result.image), (char) => char.charCodeAt(0));
}
