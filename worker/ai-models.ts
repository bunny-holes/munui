// Workers AI 부르기: 안전 검사, 세트 정하기(이름과 영어 묘사), 검색어 묘사, 그림 프롬프트. 모델 이름과 프롬프트를 여기에
// 모은다. 그림을 실제로 그리는 곳은 ai-provider.ts(제공자)다.
// 글 모델이 SVG를 직접 쓰게 하면 그림이 형편없어(2026-12 사전 시험) 그림은 늘 그림 모델이 그린다.
//
// 글 모델 고르기(2026-12-21 시험, 주제 7개 × 이름 8개): qwen2.5-coder-32b는 "물뿌리개"를 spray bottle로, "코펠"을
// 엉뚱한 칸으로 밀어 옮겼고, 이름 제안에 "자이로스코프"(캠핑)·"손님"처럼 그리기 어려운 것을 냈다. gemma-4-26b-a4b-it는
// 주제를 맥락으로 읽어 모두 맞게 옮기고(화분 → 꽃 화분, 코펠 → 캠핑 냄비) 호출 하나가 5~9 neuron으로 가장 쌌다.
// gpt-oss-120b도 맞았지만 50~80 neuron에 10~25초, gpt-oss-20b와 llama-3.3-70b는 군데군데 틀렸고(침낭 → inflatable,
// 코펠 → coffee cup), qwen3.8-27b는 80~90 neuron에 "카페테리어"를 잎사귀로 옮겼다. gemma는 생각(thinking)을 끄고
// JSON 스키마로 답을 받는다.
import { aiLimits, aiSetSize } from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import type { AiStyle } from "../src/lib/entities/ai-set/model/types.js";

/** 쓰는 모델. 모두 Workers 무료 플랜에서 된다. */
export const aiModels = {
  guard: "@cf/meta/llama-guard-3-8b",
  text: "@cf/google/gemma-4-26b-a4b-it",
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

/** 글 모델이 돌려주는 줄: 사용자 말로 된 이름과, 그릴 사물의 영어 묘사. */
interface Item {
  name: string;
  object: string;
}

/** 글 모델의 답: 줄들과, 세트 전체에 쓸 컬러 팔레트(영어 색 이름 셋). */
export interface Plan {
  items: Item[];
  palette: string;
}

const planSchema = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { name: { type: "string" }, object: { type: "string" } },
        required: ["name", "object"],
      },
    },
    palette: { type: "string" },
  },
  required: ["items", "palette"],
} as const;

/** 답에서 `{ items, palette }`를 꺼낸다. 바인딩이 미리 풀어 준 객체도, 코드 울타리가 붙은 글도 읽는다. */
export function planOf(answer: unknown): Plan {
  let value = answer;
  if (typeof value === "string") {
    const start = value.indexOf("{");
    const end = value.lastIndexOf("}");
    try {
      value = start >= 0 && end > start ? JSON.parse(value.slice(start, end + 1)) : null;
    } catch {
      value = null;
    }
  }
  const plan = (typeof value === "object" && value ? value : {}) as {
    items?: unknown;
    palette?: unknown;
  };
  const items = Array.isArray(plan.items) ? plan.items : [];
  return {
    items: items.map((item) => {
      const row = (typeof item === "object" && item ? item : {}) as {
        name?: unknown;
        object?: unknown;
      };
      return { name: oneLine(row.name, aiLimits.name), object: oneLine(row.object, 80) };
    }),
    palette: oneLine(plan.palette, 60),
  };
}

/** 글 모델에 묻는다. 생각을 끄고 JSON 스키마로 답하게 해 빠르고 싸다. */
async function ask(ai: AiRunner, system: string, user: string, temperature = 0.2): Promise<Plan> {
  const result = await ai.run(aiModels.text, {
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    max_tokens: 800,
    temperature,
    chat_template_kwargs: { enable_thinking: false },
    response_format: { type: "json_schema", json_schema: planSchema },
  });
  return planOf(answerOf(result));
}

/** 그리기 쉬운 사물을 고르는 기준. 이름 제안과 영어 묘사가 같이 쓴다. */
const drawable =
  "one concrete physical object that reads clearly as a small flat icon: a tool, item, device, vehicle, food, plant or building part with a distinctive outline";

/** 주제로 정한 세트: 칸마다 사용자 말의 이름과 그림 모델에 줄 영어 묘사, 컬러 세트가 같이 쓸 팔레트. */
export interface SetPlan {
  names: string[];
  subjects: string[];
  palette: string;
}

/**
 * 주제 하나로 세트를 정한다: 이름 8개와 칸마다 그릴 사물의 영어 묘사, 팔레트를 글 모델 한 번으로 받는다. 예전에는
 * 이름 제안과 영어 묘사를 따로 불렀고 사용자가 그 사이에 이름을 고쳤다(만들기까지 단계가 다섯이었다). 이제 만들기 한
 * 번이고, 마음에 들지 않는 칸은 만든 뒤 이름을 바꿔 다시 그린다. 이름이 모자라면(같은 이름, 빈 이름) 한 번 더 묻고,
 * 그래도 모자라면 던진다(Worker는 ai_busy로 답한다).
 */
export async function planSet(ai: AiRunner, topic: string): Promise<SetPlan> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const { items, palette } = await ask(
      ai,
      `You plan icon sets for slides. Given a topic, suggest ${aiSetSize} icons. Each icon must be ${drawable}. Avoid people, body parts, actions, feelings, abstract ideas, places, whole scenes, and things that are mostly text (signs, menus, documents with writing). No two icons may be the same kind of object, and their shapes should differ clearly. Write each name in the language of the topic text (English for an English topic, Korean for a Korean topic, Japanese for a Japanese topic), short (at most 12 characters), no numbering. For each icon also give the English object to draw in 2 to 8 words: start with its plain common English name, then add at most a few words about its most recognizable shape or part. Also choose one harmonious palette of 3 color names that suits the topic.`,
      `Topic: ${JSON.stringify(topic)}`,
      attempt === 0 ? 0.2 : 0.6,
    );
    const seen = new Set<string>();
    const picked = items.filter((item) => {
      if (!item.name || !item.object || seen.has(item.name)) return false;
      seen.add(item.name);
      return true;
    });
    if (picked.length >= aiSetSize) {
      const chosen = picked.slice(0, aiSetSize);
      return {
        names: chosen.map((item) => item.name),
        subjects: chosen.map((item) => item.object),
        palette,
      };
    }
  }
  throw new Error("글 모델이 이름을 다 주지 않았습니다.");
}

/** 검색어 하나로 그릴 것: 그림 모델에 줄 영어 묘사와 팔레트. */
export interface SketchPlan {
  subject: string;
  palette: string;
}

/**
 * 찾기 탭의 검색어를 그림 모델에 줄 영어 묘사로 옮긴다. 검색어는 어느 말이든 되고, 추상어("성장", "협업")는 사람들이
 * 그 뜻으로 쓰는 사물 하나로 바꾼다. 읽지 못하면 검색어를 그대로 쓴다(그림 모델은 한국어도 어느 정도 읽는다).
 */
export async function describeQuery(ai: AiRunner, query: string): Promise<SketchPlan> {
  try {
    const { items, palette } = await ask(
      ai,
      `You write image prompts for an icon generator. The user searched an icon library for a word in any language and wants an icon for it. Decide the single ${drawable} that best shows the word. If the word is abstract, a place, a person or an action, pick the one object people use as its symbol (for example "growth" becomes a seedling sprouting from soil, "teamwork" becomes interlocking puzzle pieces). Return one item: name is the word as given, object is a short English description of that one object, 2 to 8 words, starting with its plain common English name. Do not mention faces, text, letters, backgrounds, scenes or several objects. Also choose one palette of 3 color names that suits the word.`,
      `Search: ${JSON.stringify(query)}`,
    );
    const subject = items[0]?.object;
    if (subject) return { subject, palette };
  } catch {
    // 옮기지 못하면 검색어를 그대로 쓴다.
  }
  return { subject: oneLine(query, 60), palette: "" };
}

/** 이름을 그릴 계획: 칸마다 그림 모델에 줄 영어 묘사와, 컬러 세트가 같이 쓸 팔레트(없으면 빈 글). */
export interface SubjectPlan {
  subjects: string[];
  palette: string;
}

/**
 * 그림 모델에 줄 영어 묘사. 사용자가 바꾼 칸 이름을 주제와 함께 옮긴다: 이름을 낱말 그대로 옮기지 않고, 주제
 * 안에서 그 이름을 가장 잘 보여 주는 사물 하나를 짧게 묘사하게 한다(정원의 "화분"은 요리 냄비가 아니라 꽃 화분).
 * 같은 답에서 주제에 맞는 색 셋(팔레트)을 받아 컬러 세트의 칸마다 같이 넣는다: 칸마다 색이 제각각이던 것이 한 벌로
 * 모였다(2026-12-21 시험). 답을 읽지 못하거나 수가 맞지 않으면 이름을 그대로 쓴다(그림 모델은 한국어도 어느 정도
 * 읽는다).
 */
export async function planSubjects(
  ai: AiRunner,
  topic: string,
  names: string[],
): Promise<SubjectPlan> {
  try {
    const { items, palette } = await ask(
      ai,
      `You write image prompts for an icon generator. The user gives a topic and icon names written in any language. Read each name in the context of the topic and decide the single ${drawable} that best shows it (for example, in a gardening topic "화분" is a potted plant in a flower pot, not a cooking pot). If a name is abstract, a place, a person or an action, pick the one object people use as its symbol. For each name write a short English description of that one object, 2 to 8 words: start with its plain common English name (such as "croissant" or "stethoscope"), then add at most a few words about its most recognizable shape or part. Do not mention faces, text, letters, backgrounds, scenes or several objects. Keep the names in the same order. Also choose one harmonious palette of 3 color names that suits the topic, for drawing every icon of the set in color (for example "teal, soft white and coral red").`,
      `Topic: ${JSON.stringify(topic)}\nNames: ${JSON.stringify(names)}`,
    );
    const subjects = items.map((item) => item.object);
    if (subjects.length === names.length && subjects.every(Boolean)) return { subjects, palette };
  } catch {
    // 옮기지 못하면 이름을 그대로 쓴다.
  }
  return { subjects: names.map((name) => oneLine(name, 60)), palette: "" };
}

/**
 * 갈래마다 같은 틀에 넣어, 같은 seed로 그리면 세트가 고르게 나온다(2026-12-21 시험, 주제 3개 × 후보 프롬프트).
 * 단색: 예전 꼬리말은 청진기·체온계·주사기를 가는 선으로 그렸다. "도로 표지판 같은 굵은 그림 문자"로 부르니 선이 굵고
 * 부품이 큰 덩어리로 줄었다. 컬러: "soft pastel"은 바탕과 거의 같은 색이 나와 바탕을 지우면 흐릿했다. 진한 테두리와
 * 맑은 면 색을 부르니 슬라이드에서도 또렷하다("vibrant"만 주면 빨강·파랑이 튀어 세트가 들쭉날쭉했다). 팔레트가 있으면
 * 칸마다 같은 색 셋으로 그리게 한다.
 *
 * 첫 칸 그림을 참고 그림(input_image_0)으로 넣어 세트를 맞추는 것도 시험했지만, 색은 고르게 모였으나 컬러 48칸 중
 * 2칸이 참고 그림의 사물을 그대로 그렸고(장갑 자리에 화분) 단색은 선이 오히려 가늘어져 쓰지 않는다.
 */
const styleFrames: Record<AiStyle, (subject: string, palette: string) => string> = {
  glyph: (subject) =>
    `bold solid black pictogram of ${subject}, heavy filled silhouette like a road sign symbol, all strokes very thick, simplified to a few big shapes, no thin lines, no tiny parts, pure black on pure white, centered, no text, no shading, consistent icon set style`,
  color: (subject, palette) =>
    `${subject} as a flat color icon, ${palette ? `limited palette of ${palette}, ` : ""}bold rich colors (not pale, not washed out), thick dark outline, solid flat fills, simple chunky shapes, plain white background, centered, no text, no shadow, consistent icon set style`,
};

export function imagePrompt(subject: string, style: AiStyle, palette = ""): string {
  return styleFrames[style](subject, palette);
}
