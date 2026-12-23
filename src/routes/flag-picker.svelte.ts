import { insertSize, insertSizes } from "#lib/entities/icon-set/index.js";
import type { FlagLook, FlagRegion, FlagShape } from "#lib/entities/flag/index.js";
import { read, write } from "#lib/shared/storage/index.js";

export const flagShapes = ["circle", "rounded", "rect", "square"] as const satisfies FlagShape[];

const shapeKey = "munui.flag.shape";
const outlineKey = "munui.flag.outline";
const sizeKey = "munui.flag.size";

/** 국기 탭의 고르기 상태: 검색어, 대륙, 모양, 고른 국기들. 모양과 크기는 이 기기에 남는다. */
export class FlagPicker {
  query = $state("");
  region = $state<FlagRegion | null>(null);
  look = $state.raw<FlagLook>({
    shape: flagShapes.find((shape) => shape === read(shapeKey)) ?? "circle",
    outline: read(outlineKey) !== "0",
    size: insertSizes.find((step) => step.value === Number(read(sizeKey)))?.value ?? insertSize,
  });
  /** 고른 국기들. 고른 차례대로 넣는다. */
  picked = $state.raw<string[]>([]);

  /** 미리보기에 보이는 국기: 마지막으로 고른 것. */
  get selected(): string | null {
    return this.picked.at(-1) ?? null;
  }

  search = (query: string): void => {
    this.query = query;
  };

  setRegion = (region: FlagRegion | null): void => {
    this.region = region;
  };

  setLook = (change: Partial<FlagLook>): void => {
    this.look = { ...this.look, ...change };
    write(shapeKey, this.look.shape);
    write(outlineKey, this.look.outline ? "1" : "0");
    write(sizeKey, String(this.look.size));
  };

  /** 하나만 고른다. `more`면 고른 것에 더하거나, 이미 고른 것이면 뺀다. */
  choose = (code: string, more = false): void => {
    if (!more) this.picked = [code];
    else if (this.picked.includes(code)) this.picked = this.picked.filter((item) => item !== code);
    else this.picked = [...this.picked, code];
  };

  clear = (): void => {
    this.picked = [];
  };
}
