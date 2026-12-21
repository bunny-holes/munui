import {
  aiSketchSize,
  drawSketches,
  fetchAiQuota,
  pngOfBase64,
  type AiQuota,
  type AiStyle,
} from "#lib/entities/ai-set/index.js";
import { t, tError } from "#lib/shared/i18n/index.js";
import { refine, type AiCell } from "./ai-maker.svelte.js";

/** 찾기 탭의 "AI로 그리기"가 Worker와 브라우저에 맡기는 일. 시험에서는 가짜로 바꾼다. */
export interface AiSketchApi {
  draw: typeof drawSketches;
  quota: typeof fetchAiQuota;
  /** 원본 PNG를 다듬는다: 단색은 SVG 글로 따고, 컬러는 흰 바탕을 지운 PNG로. */
  refine: (style: AiStyle, png: Blob) => Promise<string | Blob>;
}

const defaultApi: AiSketchApi = { draw: drawSketches, quota: fetchAiQuota, refine };

const now = () => performance.now();

/**
 * 찾기 탭의 "AI로 그리기" 상태. 검색어 하나로 안 4개를 동시에 그리고, 오는 대로 다듬어 칸에 채운다(전체를 기다리지
 * 않는다). 고른 칸은 찾기 탭의 넣기 판이 다른 아이콘처럼 색·배경을 입혀 넣거나 복사한다.
 */
export class AiSketch {
  readonly #api: AiSketchApi;

  /** 지금 칸들을 그린 검색어. */
  query = $state("");
  /** 다음에 그릴 갈래. 단색이 기본이다. */
  style = $state<AiStyle>("glyph");
  /** 지금 칸들을 그린 갈래. */
  drawnStyle = $state<AiStyle>("glyph");
  cells = $state<AiCell[]>([]);
  busy = $state(false);
  error = $state<string | null>(null);
  quota = $state<AiQuota | null>(null);
  selected = $state<number | null>(null);
  /** 마지막 그리기의 기다림(ms): 누른 뒤 첫 칸이 보일 때까지(first), 모든 칸이 끝날 때까지(all). */
  timing = $state<{ first: number | null; all: number | null } | null>(null);

  /** 한 번 그릴 때 쓰는 그림 장수. */
  readonly cost = $derived(this.quota?.costs.sketch ?? aiSketchSize);
  /** 오늘 몫이 모자라면 false. 남은 수를 받기 전에는 그려 보고 Worker가 거절하게 한다. */
  readonly enough = $derived(this.quota === null || this.quota.left >= this.cost);
  readonly canDraw = $derived(!this.busy && this.enough);
  /** 다 그린 칸 수. */
  readonly done = $derived(this.cells.filter((cell) => cell.state === "ready").length);
  /** 판을 보일지: 그렸거나, 그리는 중이거나, 실패를 알릴 때. */
  readonly open = $derived(this.cells.length > 0 || this.busy || this.error !== null);

  #generation = 0;

  constructor(api: AiSketchApi = defaultApi) {
    this.#api = api;
  }

  refreshQuota = async (): Promise<void> => {
    try {
      this.quota = await this.#api.quota();
    } catch {
      this.quota = null;
    }
  };

  /** 검색어 하나로 안 4개를 그린다(그림 4장 몫). 칸은 Worker가 보내는 대로 하나씩 채운다. */
  draw = async (query: string, style: AiStyle = this.style): Promise<void> => {
    const text = query.trim();
    if (!text || this.busy) return;
    const generation = ++this.#generation;
    const started = now();
    this.query = text;
    this.style = style;
    this.drawnStyle = style;
    this.busy = true;
    this.error = null;
    this.selected = null;
    this.timing = { first: null, all: null };
    this.cells = Array.from({ length: aiSketchSize }, () => ({ state: "waiting" }));
    const refining: Promise<void>[] = [];
    const live = () => generation === this.#generation;
    const set = (index: number, cell: AiCell) => {
      if (!live()) return;
      this.cells = this.cells.map((old, at) => (at === index ? cell : old));
    };
    try {
      await this.#api.draw(text, style, (event) => {
        if (!live()) return;
        if (event.type === "plan") {
          this.cells = this.cells.map(() => ({ state: "drawing" }));
          if (this.quota) this.quota = { ...this.quota, left: event.left };
        } else if (event.type === "picture") {
          refining.push(
            this.#api.refine(style, pngOfBase64(event.png)).then(
              (refined) => {
                set(
                  event.index,
                  typeof refined === "string"
                    ? { state: "ready", svg: refined, png: null }
                    : { state: "ready", svg: null, png: refined },
                );
                if (live() && this.timing?.first === null)
                  this.timing = { ...this.timing, first: now() - started };
              },
              (error: unknown) =>
                set(event.index, { state: "failed", error: tError(error, "ai.fail.draw") }),
            ),
          );
        } else if (event.type === "failed") {
          set(event.index, { state: "failed", error: t("ai.fail.draw") });
        } else if (this.quota) {
          this.quota = { ...this.quota, left: event.left };
        }
      });
      await Promise.all(refining);
      if (!live()) return;
      // 답이 끊겨 오지 않은 칸은 실패로 둔다.
      this.cells = this.cells.map((cell) =>
        cell.state === "ready" || cell.state === "failed"
          ? cell
          : { state: "failed", error: t("ai.fail.draw") },
      );
      this.timing = { first: this.timing?.first ?? null, all: now() - started };
      if (import.meta.env.DEV) console.debug("[munui] AI로 그리기 기다림(ms)", this.timing);
    } catch (error) {
      if (!live()) return;
      this.error = tError(error, "aiSketch.fail");
      this.cells = [];
    } finally {
      if (live()) this.busy = false;
      void this.refreshQuota();
    }
  };

  /** 다 된 칸을 고른다. */
  select = (index: number): void => {
    if (this.cells[index]?.state === "ready") this.selected = index;
  };

  /** 판을 닫는다. 늦게 오는 그림은 버린다. */
  close = (): void => {
    this.#generation += 1;
    this.busy = false;
    this.cells = [];
    this.error = null;
    this.selected = null;
  };
}
