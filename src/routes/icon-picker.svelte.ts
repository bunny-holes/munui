import {
  composeSvg,
  fetchSvg,
  insertSize,
  insertSizes,
  type IconLook,
  type IconSetDefinition,
  type OptionValue,
  type OptionValues,
  crossKey,
  flagSet,
  flagShapes,
  lookOn,
  splitKey,
} from "#lib/entities/icon-set/index.js";
import { read, write } from "#lib/shared/storage/index.js";

/** 세트 대신 고르는 "전체 세트". 모든 세트에서 찾고, 고른 칸은 `세트/아이콘` 이름이다. */
export const allSets = "*";

/** 세트 대신 고르는 "즐겨찾기". 별을 누른 아이콘만 보이고, 고른 칸은 전체 세트처럼 `세트/아이콘` 이름이다. */
export const favoriteSets = "@favorites";

/** 격자가 보이는 범위: 세트 하나, 모든 세트, 즐겨찾기. */
export type PickerScope = "set" | "all" | "favorites";

/** 격자에 한 번에 더 보이는 아이콘 수. */
export const pageSize = 60;

/** 격자의 가로 칸 수. 적을수록 아이콘이 크다. 어느 쪽이든 pageSize를 나누어떨어뜨려 마지막 줄이 찬다. */
export const columnChoices = [2, 3, 4] as const;
export type Columns = (typeof columnChoices)[number];

const columnsKey = "munui.columns";
const setKey = "munui.set";
const sizeKey = "munui.size";

/** 지난번에 고른 세트(전체 세트면 `allSets`, 즐겨찾기면 `favoriteSets`). 없거나 읽지 못하면 첫 세트다. */
function savedSet(sets: readonly IconSetDefinition[]): string {
  const last = read(setKey);
  const saved = last === "flag" || last === "flagpack" ? flagSet.id : last;
  if (saved === allSets || saved === favoriteSets) return saved;
  return (sets.find((set) => set.id === saved) ?? sets[0]).id;
}

const flagShapeKey = "munui.flag.shape";
const flagOutlineKey = "munui.flag.outline";

/** 지난번에 고른 국기 모양. 국기를 고를 때마다 이 모양으로 시작한다. */
function savedFlag(): OptionValues {
  const shape = flagShapes.find((item) => item === read(flagShapeKey));
  return { ...(shape ? { style: shape } : {}), outline: read(flagOutlineKey) !== "0" };
}

/** 지난번에 고른 칸 수. 저장소를 막은 환경에서도 작업창은 열려야 해서 읽지 못하면 4칸이다. */
function savedColumns(): Columns {
  const saved = Number(read(columnsKey));
  return columnChoices.find((columns) => columns === saved) ?? 4;
}

/** 지난번에 고른 넣는 크기(pt). 단계에 없거나 읽지 못하면 기본 크기다. */
function savedSize(): number {
  const saved = Number(read(sizeKey));
  return insertSizes.find((step) => step.value === saved)?.value ?? insertSize;
}

export const defaultLook: IconLook = {
  color: "#1f1f1f",
  background: "none",
  backgroundColor: "#ffffff",
  size: insertSize,
};

/** 작업창 하나의 고르기 상태: 세트, 검색어, 세트 값, 모양, 고른 아이콘, 격자 길이. */
export class IconPickerState {
  readonly #sets: readonly IconSetDefinition[];
  readonly #defaults: (set: IconSetDefinition) => OptionValues;

  /** 목록을 받는 세트. 전체 세트에서는 마지막으로 고른 세트가 남는다. */
  setId = $state("");
  /** 세트 하나에서 찾는지, 모든 세트에서 찾는지, 즐겨찾기를 보는지. */
  scope = $state<PickerScope>("set");
  query = $state("");
  values = $state<OptionValues>({});
  look = $state<IconLook>({ ...defaultLook, size: savedSize() });
  /** 미리보기와 설정이 따르는 칸. 여러 개 골랐으면 그중 마지막으로 누른 칸이다. */
  selected = $state<string | null>(null);
  /** 여러 개 고른 칸들(Shift·Ctrl 누르기). 둘 이상일 때만 차고, 넣기는 이것을 차례로 넣는다. */
  marked = $state<string[]>([]);
  limit = $state(pageSize);
  columns = $state<Columns>(savedColumns());

  /** 국기의 모양과 테두리. 어느 세트에서 고르든 모든 국기가 같은 모양이다. */
  #flag = $state<OptionValues>(savedFlag());
  /** 다른 세트의 칸(맨 앞에 끼운 국기)을 고른 동안 맡아 두는, 보고 있는 세트의 값. */
  #parked = $state<OptionValues | null>(null);

  /** 고른 칸의 세트와 아이콘 이름. 전체 세트에서는 `세트/아이콘`을 나눈다. */
  readonly #picked = $derived.by(() => {
    if (!this.selected) return null;
    return this.#split(this.selected);
  });
  /** 지금 설정과 넣기가 따르는 세트: 전체 세트에서 칸을 골랐으면 그 칸의 세트다. */
  readonly set = $derived.by(() => {
    const id = this.#picked?.setId ?? this.setId;
    return this.#sets.find((set) => set.id === id) ?? this.#sets[0];
  });
  /** 보고 있는 세트. 맨 앞에 끼운 국기를 골라도 바뀌지 않는다. */
  readonly home = $derived.by(
    () => this.#sets.find((set) => set.id === this.setId) ?? this.#sets[0],
  );
  /** 보고 있는 세트의 값. 격자를 이 값으로 그린다. */
  get homeValues(): OptionValues {
    return this.#parked ?? this.values;
  }
  /** 고른 아이콘의 세트와 이름. 고르지 않았으면 null. */
  get picked(): { setId: string; name: string } | null {
    return this.#picked;
  }
  /** 넣을 칸들의 세트와 이름. 여러 개 골랐으면 고른 차례대로, 아니면 고른 칸 하나다. */
  get pickedAll(): { setId: string; name: string }[] {
    const names = this.marked.length > 1 ? this.marked : this.selected ? [this.selected] : [];
    return names.flatMap((name) => this.#split(name) ?? []);
  }
  readonly svgUrl = $derived(this.#picked ? this.set.svgUrl(this.#picked.name, this.values) : null);

  constructor(
    sets: readonly IconSetDefinition[],
    defaults: (set: IconSetDefinition) => OptionValues,
  ) {
    this.#sets = sets;
    this.#defaults = defaults;
    const saved = savedSet(sets);
    this.scope = saved === allSets ? "all" : saved === favoriteSets ? "favorites" : "set";
    this.setId = this.scope === "set" ? saved : sets[0].id;
    this.values = this.startOf(this.set);
  }

  /** 세트를 고를 때 시작하는 값: 세트의 기본값, 국기는 지난번 모양. */
  startOf = (set: IconSetDefinition): OptionValues => ({
    ...this.#defaults(set),
    ...(set.id === flagSet.id ? this.#flag : {}),
  });

  /** 칸 이름을 세트와 아이콘으로. `세트/아이콘`이면 나누고, 세트 하나에서는 지금 세트의 아이콘이다. */
  #split(name: string): { setId: string; name: string } | null {
    return splitKey(name) ?? (this.scope === "set" ? { setId: this.setId, name } : null);
  }

  /** 고른 것을 풀고, 맡아 둔 세트 값을 되돌린다. */
  #release(): void {
    this.selected = null;
    this.marked = [];
    if (this.#parked) this.values = this.#parked;
    this.#parked = null;
  }

  /** 세트를 고른다. `values`(세트 고르기에서 거른 디자인의 값)가 있으면 기본값 위에 얹는다. */
  chooseSet = (id: string, values: OptionValues = {}): void => {
    if (id === allSets || id === favoriteSets) {
      this.scope = id === allSets ? "all" : "favorites";
      this.#release();
      this.limit = pageSize;
      write(setKey, id);
      return;
    }
    const set = this.#sets.find((candidate) => candidate.id === id);
    if (!set) return;
    if (this.scope !== "set") {
      this.scope = "set";
      this.#release();
      this.limit = pageSize;
      this.setId = set.id;
      this.values = { ...this.startOf(set), ...values };
      write(setKey, set.id);
      return;
    }
    if (set.id === this.setId) {
      if (this.#parked) this.#release();
      this.values = { ...this.values, ...values };
      return;
    }
    this.#release();
    this.setId = set.id;
    this.values = { ...this.startOf(set), ...values };
    this.limit = pageSize;
    write(setKey, set.id);
  };

  search = (query: string): void => {
    this.query = query;
    this.limit = pageSize;
  };

  setOption = (key: string, value: OptionValue): void => {
    this.values = { ...this.values, [key]: value };
    if (this.set.id !== flagSet.id) return;
    this.#flag = { ...this.#flag, [key]: value };
    write(
      key === "outline" ? flagOutlineKey : flagShapeKey,
      key === "outline" ? (value ? "1" : "0") : String(value),
    );
  };

  setLook = (change: Partial<IconLook>): void => {
    this.look = { ...this.look, ...change };
    if (change.size !== undefined) write(sizeKey, String(change.size));
  };

  /** 칸 하나를 고른다. 여러 개 고른 것은 푼다. 다른 세트의 칸을 고르면 그 세트의 기본값으로 바꾼다. */
  select = (name: string): void => {
    this.marked = [];
    this.#focus(name);
  };

  /** 여러 개를 고른다. `primary`가 미리보기와 설정이 따르는 칸이다. 하나 이하면 한 개 고르기와 같다. */
  mark = (names: string[], primary: string | null): void => {
    if (!primary || names.length === 0) {
      this.clear();
      return;
    }
    this.marked = names.length > 1 ? [...names] : [];
    this.#focus(primary);
  };

  /** 고른 것을 모두 푼다. */
  clear = (): void => this.#release();

  #focus(name: string): void {
    const before = this.set.id;
    const { values } = this;
    this.selected = name;
    if (this.set.id === before) return;
    if (this.scope === "set" && this.set.id === this.setId) {
      this.values = this.#parked ?? values;
      this.#parked = null;
      return;
    }
    if (this.scope === "set") this.#parked = values;
    this.values = this.startOf(this.set);
  }

  /**
   * 기록의 아이콘을 그때의 세트 값으로 다시 고른다. 전체 세트에서는 전체 세트에 머물고, 세트 하나에서는 그 세트로
   * 옮긴다. 검색어는 그대로 두어 격자가 바뀌지 않게 한다.
   */
  restore = (setId: string, name: string, values: OptionValues): void => {
    const set = this.#sets.find((candidate) => candidate.id === setId);
    if (!set) return;
    this.marked = [];
    if (this.scope !== "set") {
      this.selected = crossKey(set.id, name);
    } else {
      this.chooseSet(set.id);
      this.selected = name;
    }
    this.values = { ...this.#defaults(set), ...values };
  };

  setColumns = (columns: Columns): void => {
    this.columns = columns;
    write(columnsKey, String(columns));
  };

  more = (): void => {
    this.limit += pageSize;
  };

  /** 아무 아이콘이나 정한 값과 모양으로 그린 SVG. 받지 못했으면 null. */
  drawn = async (
    icon: { setId: string; name: string; values: OptionValues },
    look: IconLook,
  ): Promise<string | null> => {
    const set = this.#sets.find((candidate) => candidate.id === icon.setId);
    if (!set) return null;
    try {
      const values = { ...this.#defaults(set), ...icon.values };
      return composeSvg(await fetchSvg(set.svgUrl(icon.name, values)), lookOn(set, look));
    } catch {
      return null;
    }
  };

  /**
   * 넣을 칸마다 지금 모양을 입힌 SVG. 지금 세트의 칸은 지금 값으로, 다른 세트의 칸은 `valuesOf`(즐겨찾기의 값)나 그
   * 세트의 기본값으로 그린다. 받지 못한 칸은 svg가 null이다. 모양은 누른 순간의 것이라 모두 같은 크기로 들어간다.
   */
  composedAll = async (
    valuesOf: (setId: string, name: string) => OptionValues | undefined = () => undefined,
  ): Promise<{ setId: string; name: string; values: OptionValues; svg: string | null }[]> => {
    const look = this.look;
    const current = this.set.id;
    const values = this.values;
    return Promise.all(
      this.pickedAll.map(async (icon) => {
        const set = this.#sets.find((candidate) => candidate.id === icon.setId);
        const chosen =
          icon.setId === current
            ? values
            : this.#parked && icon.setId === this.setId
              ? this.#parked
              : { ...(set ? this.startOf(set) : {}), ...valuesOf(icon.setId, icon.name) };
        if (!set) return { ...icon, values: chosen, svg: null };
        try {
          const svg = composeSvg(await fetchSvg(set.svgUrl(icon.name, chosen)), lookOn(set, look));
          return { ...icon, values: chosen, svg };
        } catch {
          return { ...icon, values: chosen, svg: null };
        }
      }),
    );
  };

  /**
   * 고른 아이콘에 지금 모양을 입힌 SVG. 고르지 않았거나 받지 못했으면 null이다. 주소와 모양은 `await` 앞에서 읽어
   * 둘 중 하나가 바뀌면 다시 만든다.
   */
  composed = async (): Promise<string | null> => {
    const url = this.svgUrl;
    const look = lookOn(this.set, this.look);
    if (!url) return null;
    try {
      return composeSvg(await fetchSvg(url), look);
    } catch {
      return null;
    }
  };
}
