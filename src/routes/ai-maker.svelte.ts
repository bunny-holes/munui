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

/** 만들기 탭이 Worker와 브라우저에 맡기는 일. 시험에서는 가짜로 바꾼다. */
export interface AiMakerApi {
  /** 이 작업창의 열쇠. 건의와 같은 것이다. */
  client: () => string;
  quota: typeof fetchAiQuota;
  ideas: typeof fetchIdeas;
  create: typeof createAiSet;
  set: typeof fetchAiSet;
  draw: typeof drawAiIcon;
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
  if (!svg) throw new Error("그림에서 모양을 찾지 못했습니다.");
  return svg;
}

const defaultApi: AiMakerApi = {
  client: () => clientKey(),
  quota: fetchAiQuota,
  ideas: fetchIdeas,
  create: createAiSet,
  set: fetchAiSet,
  draw: drawAiIcon,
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

const reason = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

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

  /** 다 그린 칸 수. */
  readonly done = $derived(this.cells.filter((cell) => cell.state === "ready").length);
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
      this.error = reason(error, "이름을 받지 못했습니다. 인터넷 연결을 확인하세요.");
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
      this.error = reason(error, "세트를 만들지 못했습니다.");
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
      this.error = reason(error, "세트를 받지 못했습니다.");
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
      this.error = "공유 주소를 읽지 못했습니다. 무늬의 /s/… 주소를 붙여 넣어 주세요.";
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
  };

  select = (index: number): void => {
    if (this.cells[index]?.state === "ready") this.selected = index;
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
      this.error = reason(error, "신고하지 못했습니다.");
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
      this.error = reason(error, "주소를 복사하지 못했습니다.");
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
          this.#cell(
            index,
            { state: "failed", error: reason(error, "그리지 못했습니다.") },
            generation,
          );
        }
      }
    };
    await Promise.all(Array.from({ length: drawingAtOnce }, work));
  }

  async #one(set: AiSet, index: number): Promise<AiCell> {
    if (set.ready[index]) {
      return set.style === "glyph"
        ? { state: "ready", svg: await this.#api.glyph(set.id, index), png: null }
        : { state: "ready", svg: null, png: await this.#api.picture(set.id, index) };
    }
    if (!set.mine) return { state: "failed", error: "만든 사람이 아직 그리지 않은 칸입니다." };
    const client = this.#api.client();
    const raw = await this.#api.draw(set.id, index, client);
    const refined = await this.#api.refine(set.style, raw);
    await this.#api.upload(set.id, index, set.style, refined, client);
    return typeof refined === "string"
      ? { state: "ready", svg: refined, png: null }
      : { state: "ready", svg: null, png: refined };
  }
}
