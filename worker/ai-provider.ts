// 그림 그리기 제공자. 지금은 Workers AI 하나이지만, 나중에 사용자가 자기 AI(API 키를 넣은 다른 서비스나 로컬 모델)를
// 붙일 수 있게 그리기를 이 틀 뒤로 숨긴다. 부르는 쪽(ai-sets.ts)은 프롬프트와 seed를 주고 PNG 바이트를 받기만 하고,
// 어느 모델이 어떻게 그리는지는 모른다. 새 제공자는 PictureProvider를 채우고 pictureProviderOf가 고르게 하면 된다(예:
// 요청에 실린 사용자 설정이나 계정에 따라). 글 모델(이름 제안, 묘사)과 안전 검사는 아직 Workers AI에 둔다.
import { aiImageSize } from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import { aiModels, runnerOf, type AiRunner } from "./ai-models.js";

/** 그림 한 장 주문: 영어 프롬프트, seed, 한 변의 픽셀 수(정사각형). */
export interface PictureOrder {
  prompt: string;
  seed: number;
  size: number;
}

/** 그림을 그리는 곳. */
export interface PictureProvider {
  /** 제공자 이름(예: `workers-ai`). 기록과 시험에 쓴다. */
  readonly name: string;
  /** 그림 한 장을 PNG 바이트로 그린다. 그리지 못하면 던진다. */
  draw(order: PictureOrder): Promise<Uint8Array>;
}

/** 주문의 기본 크기. */
export const pictureSize = aiImageSize;

/** Workers AI의 그림 모델(flux-2-klein-4b). 입력은 multipart form이고 답은 base64 PNG다. */
export function workersAiPictures(ai: AiRunner): PictureProvider {
  return {
    name: "workers-ai",
    async draw({ prompt, seed, size }) {
      const form = new FormData();
      form.append("prompt", prompt);
      form.append("width", String(size));
      form.append("height", String(size));
      form.append("seed", String(seed));
      const body = new Response(form);
      const result = (await ai.run(aiModels.image, {
        multipart: { body: body.body, contentType: body.headers.get("Content-Type") },
      })) as { image?: unknown } | null;
      if (typeof result?.image !== "string") throw new Error("그림 모델이 그림을 주지 않았습니다.");
      return Uint8Array.from(atob(result.image), (char) => char.charCodeAt(0));
    },
  };
}

/** 이 요청에 쓸 제공자. 지금은 늘 Workers AI다. */
export function pictureProviderOf(env: Env): PictureProvider {
  return workersAiPictures(runnerOf(env));
}
