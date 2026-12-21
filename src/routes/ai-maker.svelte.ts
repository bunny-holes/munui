import {
  aiSetIdOf,
  aiSetSize,
  aiSketchSize,
  checkAiDraft,
  createAiSet,
  decodePng,
  drawAiIcon,
  encodePng,
  fetchAiGlyph,
  fetchAiPicture,
  fetchAiQuota,
  fetchAiSet,
  forgetAiSet,
  redrawAiIcon,
  reportAiSet,
  saveAiSet,
  savedAiSets,
  traceGlyph,
  trimColor,
  uploadAiIcon,
  type AiQuota,
  type AiSet,
  type AiStyle,
  type SavedAiSet,
} from "#lib/entities/ai-set/index.js";
import { clientKey } from "#lib/entities/suggestion/index.js";
import { t, tError } from "#lib/shared/i18n/index.js";

/** 만들기 탭이 Worker와 브라우저에 맡기는 일. 시험에서는 가짜로 바꾼다. */
export interface AiMakerApi {
  /** 이 작업창의 열쇠. 건의와 같은 것이다. */
  client: () => string;
  quota: typeof fetchAiQuota;
  create: typeof createAiSet;
  set: typeof fetchAiSet;
  draw: typeof drawAiIcon;
  redraw: typeof redrawAiIcon;
  upload: typeof uploadAiIcon;
  glyph: typeof fetchAiGlyph;
  picture: typeof fetchAiPicture;
  report: typeof reportAiSet;
  /** 원본 PNG를 다듬는다: 단색은 SVG 글로 따고, 컬러는 흰 바탕을 지운 PNG로. */
  refine: (style: AiStyle, png: Blob) => Promise<string | Blob>;
  /** 작업창이 기억하는 세트 목록. */
  library: {
    list: () => SavedAiSet[];
    save: (item: SavedAiSet) => SavedAiSet[];
    forget: (id: string) => SavedAiSet[];
  };
}

/** 칸 하나: 기다림(그릴 것을 정하는 중), 그리는 중, 다 됨(그림), 실패. 만들기 탭과 찾기의 AI 안이 같이 쓴다. */
export type AiCell =
  | { state: "waiting" }
  | { state: "drawing" }
  | { state: "ready"; svg: string; png: null }
  | { state: "ready"; svg: null; png: Blob }
  | { state: "failed"; error: string };

/** 브라우저에서 원본을 다듬는다. 단색은 imagetracerjs로 따고, 컬러는 흰 바탕을 지운다. */
export async function refine(style: AiStyle, png: Blob): Promise<string | Blob> {
  const pixels = await decodePng(png);
  if (style === "color") return encodePng(trimColor(pixels));
  const svg = await traceGlyph(pixels);
  if (!svg) throw new Error(t("ai.fail.trace"));
  return svg;
}

const defaultApi: AiMakerApi = {
  client: () => clientKey(),
  quota: fetchAiQuota,
  create: createAiSet,
  set: fetchAiSet,
  draw: drawAiIcon,
  redraw: redrawAiIcon,
  upload: uploadAiIcon,
  glyph: fetchAiGlyph,
  picture: fetchAiPicture,
  report: reportAiSet,
  refine,
  library: {
    list: () => savedAiSets(),
    save: (item) => saveAiSet(item),
    forget: (id) => forgetAiSet(id),
  },
};

/**
 * 한 번에 그리는 칸 수. 그림 하나가 2~3초라 둘씩 그리던 때는 8칸이 10초 남짓이었다. 넷씩 그리면 두 번이라 5~6초다.
 * 그리기는 칸마다 따로 요청이라 하나가 늦어도 다른 칸은 끝나는 대로 보인다.
 */
const drawingAtOnce = 4;

/** 지금 시각(ms). 기다림을 재는 데 쓴다. */
const now = () => performance.now();

/** 만들기 탭의 상태: 주제와 갈래, 만들기, 연 세트와 그 칸들, 기억하는 세트. */
export class AiMaker {
  readonly #api: AiMakerApi;

  topic = $state("");
  style = $state<AiStyle>("glyph");
  quota = $state<AiQuota | null>(null);
  /** 기다리는 일: 세트 열기(이름 정하기), 공유 세트 받기. */
  busy = $state<"create" | "open" | null>(null);
  /**
   * 마지막 만들기의 기다림(ms): 만들기를 누른 뒤 이름이 보일 때까지(named), 첫 칸이 보일 때까지(first), 모든 칸이
   * 끝날 때까지(all).
   */
  timing = $state<{ named: number | null; first: number | null; all: number | null } | null>(null);
  /** 폼에서 실패한 까닭. */
  error = $state<string | null>(null);
  saved = $state<SavedAiSet[]>([]);
  /** 연 세트. 없으면 폼을 보인다. */
  current = $state<AiSet | null>(null);
  cells = $state<AiCell[]>([]);
  selected = $state<number | null>(null);
  /** 신고를 보냈으면 true. */
  reported = $state(false);
  /** 공유 주소를 복사했으면 잠깐 true. */
  linkCopied = $state(false);
  /** 다시 그리는 칸. 한 번에 한 칸만 다시 그린다. */
  redrawing = $state<number | null>(null);

  /** 다 그린 칸 수. */
  readonly done = $derived(this.cells.filter((cell) => cell.state === "ready").length);
  /** 일마다 쓰는 그림 장수. 남은 수를 받기 전에는 칸 수로 본다. */
  readonly costs = $derived(
    this.quota?.costs ?? { set: aiSetSize, sketch: aiSketchSize, redraw: 1 },
  );
  /** 고른 칸을 다시 그릴 수 있으면 true: 내 세트이고, 다 그렸거나 실패한 칸이고, 오늘 몫이 남았다. */
  readonly canRedraw = $derived(
    this.current?.mine === true &&
      this.redrawing === null &&
      this.selected !== null &&
      (this.cells[this.selected]?.state === "ready" ||
        this.cells[this.selected]?.state === "failed") &&
      (this.quota?.left ?? this.costs.redraw) >= this.costs.redraw,
  );
  readonly canMake = $derived(
    this.busy === null &&
      checkAiDraft({ topic: this.topic, style: this.style }).ok &&
      (this.quota?.left ?? this.costs.set) >= this.costs.set,
  );

  /** 연 세트가 바뀌면 오르는 수. 지난 세트의 늦은 결과를 버린다. */
  #generation = 0;

  constructor(api: AiMakerApi = defaultApi) {
    this.#api = api;
  }

  /** 처음 열 때: 기억하는 세트와 오늘 남은 수를 읽는다. */
  async start(): Promise<void> {
    this.saved = this.#api.library.list();
    await this.refreshQuota();
  }

  async refreshQuota(): Promise<void> {
    try {
      this.quota = await this.#api.quota();
    } catch {
      this.quota = null;
    }
  }

  /**
   * 주제로 세트를 만든다. 한 번 누르면 이름 정하기(Worker의 글 모델)와 세트 열기(그림 8장 몫), 칸 그리기가 이어서
   * 돈다. 이름을 정하는 동안에도 칸 8개를 기다림으로 보여, 무엇이 오는지 알 수 있게 한다.
   */
  make = async (): Promise<void> => {
    if (!this.canMake) return;
    const started = now();
    this.#generation += 1;
    this.busy = "create";
    this.error = null;
    this.current = null;
    this.selected = null;
    this.cells = Array.from({ length: aiSetSize }, () => ({ state: "waiting" }));
    this.timing = { named: null, first: null, all: null };
    const generation = this.#generation;
    let set: AiSet;
    try {
      set = await this.#api.create({ topic: this.topic, style: this.style }, this.#api.client());
    } catch (error) {
      if (generation === this.#generation) {
        this.error = tError(error, "ai.fail.create");
        this.cells = [];
      }
      return;
    } finally {
      this.busy = null;
    }
    if (generation !== this.#generation) {
      // 기다리다 닫았으면 세트는 목록에만 남긴다(몫은 이미 썼다).
      this.saved = this.#api.library.save({ id: set.id, topic: set.topic, style: set.style });
      return;
    }
    this.timing = { named: now() - started, first: null, all: null };
    void this.refreshQuota();
    this.#show(set);
    await this.#fill(set, started);
    if (this.timing) this.timing = { ...this.timing, all: now() - started };
  };

  /** 기억하는 세트나 공유 세트를 연다. 내가 만들다 만 세트면 남은 칸을 마저 그린다. */
  open = async (id: string): Promise<void> => {
    if (this.busy) return;
    this.busy = "open";
    this.error = null;
    let set: AiSet;
    try {
      set = await this.#api.set(id, this.#api.client());
    } catch (error) {
      this.error = tError(error, "ai.fail.open");
      return;
    } finally {
      this.busy = null;
    }
    this.#show(set);
    await this.#fill(set);
  };

  /** 붙여 넣은 공유 주소의 세트를 연다(목록에 더한다). */
  addShared = async (text: string): Promise<void> => {
    const id = aiSetIdOf(text);
    if (!id) {
      this.error = t("ai.fail.link");
      return;
    }
    await this.open(id);
  };

  forget = (id: string): void => {
    this.saved = this.#api.library.forget(id);
  };

  /** 세트를 닫고 폼으로 돌아간다. */
  close = (): void => {
    this.#generation += 1;
    this.current = null;
    this.cells = [];
    this.selected = null;
    this.reported = false;
    this.redrawing = null;
  };

  select = (index: number): void => {
    const state = this.cells[index]?.state;
    // 실패한 칸도 내 세트면 골라 다시 그린다.
    if (state === "ready" || (state === "failed" && this.current?.mine)) this.selected = index;
  };

  /**
   * 칸 하나를 새 seed로 다시 그린다(그림 1장 몫을 쓴다). `name`이 칸 이름과 다르면 이름을 바꿔 그 이름으로 그린다.
   * 서버가 새 원본을 주면 다듬어 올린다. 서버가 그리지 못하면 칸을 그대로 두고, 새 원본을 받은 뒤에 다듬기나 올리기가
   * 실패하면 칸을 실패로 두어 "다시 그리기"(retry)가 몫을 더 쓰지 않고 받은 원본으로 마저 한다.
   */
  redraw = async (index: number, name?: string): Promise<void> => {
    const set = this.current;
    const before = this.cells[index];
    if (!set?.mine || this.redrawing !== null) return;
    if (before?.state !== "ready" && before?.state !== "failed") return;
    const generation = this.#generation;
    const renamed = name?.trim().replace(/\s+/g, " ") || null;
    const newName = renamed !== null && renamed !== set.names[index] ? renamed : null;
    this.redrawing = index;
    this.error = null;
    this.#cell(index, { state: "drawing" }, generation);
    const client = this.#api.client();
    let drawn: Awaited<ReturnType<AiMakerApi["redraw"]>>;
    try {
      drawn = await this.#api.redraw(set.id, index, client, newName);
    } catch (error) {
      this.#cell(index, before, generation);
      if (generation === this.#generation) this.error = tError(error, "aiRedraw.fail");
      this.redrawing = null;
      return;
    }
    if (generation === this.#generation && this.current) {
      this.current = {
        ...this.current,
        ready: this.current.ready.map((old, spot) => (spot === index ? false : old)),
        versions: this.current.versions.map((old, spot) => (spot === index ? drawn.version : old)),
        names: this.current.names.map((old, spot) => (spot === index && newName ? newName : old)),
      };
    }
    try {
      const refined = await this.#api.refine(set.style, drawn.png);
      await this.#api.upload(set.id, index, set.style, refined, client);
      this.#cell(
        index,
        typeof refined === "string"
          ? { state: "ready", svg: refined, png: null }
          : { state: "ready", svg: null, png: refined },
        generation,
      );
    } catch (error) {
      this.#cell(index, { state: "failed", error: tError(error, "ai.fail.draw") }, generation);
    } finally {
      this.redrawing = null;
      void this.refreshQuota();
    }
  };

  /** 실패한 칸을 다시 그린다. */
  retry = async (): Promise<void> => {
    if (this.current) await this.#fill(this.current);
  };

  report = async (text: string): Promise<void> => {
    if (!this.current) return;
    try {
      await this.#api.report(this.current.id, text);
      this.reported = true;
    } catch (error) {
      this.error = tError(error, "ai.fail.report");
    }
  };

  /** 공유 주소를 복사한다. */
  copyLink = async (origin: string): Promise<void> => {
    if (!this.current) return;
    try {
      await navigator.clipboard.writeText(`${origin}/s/${this.current.id}`);
      this.linkCopied = true;
      setTimeout(() => (this.linkCopied = false), 1200);
    } catch (error) {
      this.error = tError(error, "ai.fail.copyLink");
    }
  };

  #show(set: AiSet): void {
    this.#generation += 1;
    this.current = set;
    this.selected = null;
    this.reported = false;
    this.cells = set.ready.map(() => ({ state: "waiting" }));
    this.saved = this.#api.library.save({ id: set.id, topic: set.topic, style: set.style });
  }

  #cell(index: number, cell: AiCell, generation: number): void {
    if (generation !== this.#generation) return;
    this.cells = this.cells.map((old, at) => (at === index ? cell : old));
  }

  /** 다 된 칸은 받고, 남은 칸은 내 세트일 때만 그려 다듬어 올린다. drawingAtOnce칸씩 한다. */
  async #fill(set: AiSet, started?: number): Promise<void> {
    const generation = this.#generation;
    const queue = set.ready
      .map((_, index) => index)
      .filter((index) => this.cells[index]?.state !== "ready");
    const work = async () => {
      for (let index = queue.shift(); index !== undefined; index = queue.shift()) {
        this.#cell(index, { state: "drawing" }, generation);
        try {
          this.#cell(index, await this.#one(set, index), generation);
          if (
            started !== undefined &&
            this.timing?.first === null &&
            generation === this.#generation
          )
            this.timing = { ...this.timing, first: now() - started };
        } catch (error) {
          this.#cell(index, { state: "failed", error: tError(error, "ai.fail.draw") }, generation);
        }
      }
    };
    await Promise.all(Array.from({ length: drawingAtOnce }, work));
  }

  async #one(set: AiSet, index: number): Promise<AiCell> {
    if (set.ready[index]) {
      const version = set.versions[index];
      return set.style === "glyph"
        ? { state: "ready", svg: await this.#api.glyph(set.id, index, version), png: null }
        : { state: "ready", svg: null, png: await this.#api.picture(set.id, index, version) };
    }
    if (!set.mine) return { state: "failed", error: t("ai.fail.notDrawn") };
    const client = this.#api.client();
    const raw = await this.#api.draw(set.id, index, client);
    const refined = await this.#api.refine(set.style, raw);
    await this.#api.upload(set.id, index, set.style, refined, client);
    return typeof refined === "string"
      ? { state: "ready", svg: refined, png: null }
      : { state: "ready", svg: null, png: refined };
  }
}
