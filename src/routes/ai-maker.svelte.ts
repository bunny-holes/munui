import {
  aiSetIdOf,
  aiSetSize,
  checkAiDraft,
  createAiSet,
  decodePng,
  drawAiIcon,
  encodePng,
  fetchAiGlyph,
  fetchAiPicture,
  fetchAiQuota,
  fetchAiSet,
  fetchIdeas,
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
  ideas: typeof fetchIdeas;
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

/** 칸 하나: 기다림, 그리는 중, 다 됨(그림), 실패. */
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
  ideas: fetchIdeas,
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

/** 한 번에 그리는 칸 수. 그림 하나가 2~3초라 둘씩 그리면 8칸이 10초 남짓이다. */
const drawingAtOnce = 2;

const emptyNames = () => Array<string>(aiSetSize).fill("");

/** 만들기 탭의 상태: 주제와 이름, 갈래, 만들기, 연 세트와 그 칸들, 기억하는 세트. */
export class AiMaker {
  readonly #api: AiMakerApi;

  topic = $state("");
  names = $state<string[]>(emptyNames());
  style = $state<AiStyle>("glyph");
  quota = $state<AiQuota | null>(null);
  /** 기다리는 일: 이름 제안, 세트 열기, 공유 세트 받기. */
  busy = $state<"ideas" | "create" | "open" | null>(null);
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
  /** 고른 칸을 다시 그릴 수 있으면 true: 내 세트이고, 다 그렸거나 실패한 칸이고, 오늘 몫이 남았다. */
  readonly canRedraw = $derived(
    this.current?.mine === true &&
      this.redrawing === null &&
      this.selected !== null &&
      (this.cells[this.selected]?.state === "ready" ||
        this.cells[this.selected]?.state === "failed") &&
      (this.quota?.redrawLeft ?? 1) > 0,
  );
  readonly canMake = $derived(
    this.busy === null &&
      checkAiDraft({ topic: this.topic, names: this.names, style: this.style }).ok,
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

  setName = (index: number, name: string): void => {
    this.names = this.names.map((old, at) => (at === index ? name : old));
  };

  /** 주제로 이름 8개를 제안받아 칸에 채운다. 사용자가 고친 뒤 만든다. */
  suggest = async (): Promise<void> => {
    if (this.busy) return;
    this.busy = "ideas";
    this.error = null;
    try {
      const { names } = await this.#api.ideas(this.topic);
      this.names = [...names, ...emptyNames()].slice(0, aiSetSize);
    } catch (error) {
      this.error = tError(error, "ai.fail.ideas");
    } finally {
      this.busy = null;
    }
  };

  /** 세트를 열고(오늘 한도를 하나 쓴다) 칸을 그린다. */
  make = async (): Promise<void> => {
    if (!this.canMake) return;
    this.busy = "create";
    this.error = null;
    let set: AiSet;
    try {
      set = await this.#api.create(
        { topic: this.topic, names: this.names, style: this.style },
        this.#api.client(),
      );
    } catch (error) {
      this.error = tError(error, "ai.fail.create");
      return;
    } finally {
      this.busy = null;
    }
    void this.refreshQuota();
    this.#show(set);
    await this.#fill(set);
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
   * 칸 하나를 새 seed로 다시 그린다(오늘 다시 그리기 몫을 하나 쓴다). 서버가 새 원본을 주면 다듬어 올린다. 서버가
   * 그리지 못하면 칸을 그대로 두고, 새 원본을 받은 뒤에 다듬기나 올리기가 실패하면 칸을 실패로 두어 "다시 그리기"
   * (retry)가 몫을 더 쓰지 않고 받은 원본으로 마저 한다.
   */
  redraw = async (index: number): Promise<void> => {
    const set = this.current;
    const before = this.cells[index];
    if (!set?.mine || this.redrawing !== null) return;
    if (before?.state !== "ready" && before?.state !== "failed") return;
    const generation = this.#generation;
    this.redrawing = index;
    this.error = null;
    this.#cell(index, { state: "drawing" }, generation);
    const client = this.#api.client();
    let drawn: Awaited<ReturnType<AiMakerApi["redraw"]>>;
    try {
      drawn = await this.#api.redraw(set.id, index, client);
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

  /** 다 된 칸은 받고, 남은 칸은 내 세트일 때만 그려 다듬어 올린다. 둘씩 한다. */
  async #fill(set: AiSet): Promise<void> {
    const generation = this.#generation;
    const queue = set.ready
      .map((_, index) => index)
      .filter((index) => this.cells[index]?.state !== "ready");
    const work = async () => {
      for (let index = queue.shift(); index !== undefined; index = queue.shift()) {
        this.#cell(index, { state: "drawing" }, generation);
        try {
          this.#cell(index, await this.#one(set, index), generation);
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
