import {
  composeSvg,
  fetchSvg,
  type IconLook,
  type IconSetDefinition,
  type OptionValue,
  type OptionValues,
  crossKey,
  splitKey,
} from "#lib/entities/icon-set/index.js";

/** 세트 대신 고르는 "전체 세트". 모든 세트에서 찾고, 고른 칸은 `세트/아이콘` 이름이다. */
export const allSets = "*";

/** 격자에 한 번에 더 보이는 아이콘 수. */
export const pageSize = 60;

/** 격자의 가로 칸 수. 적을수록 아이콘이 크다. 어느 쪽이든 pageSize를 나누어떨어뜨려 마지막 줄이 찬다. */
export const columnChoices = [2, 3, 4] as const;
export type Columns = (typeof columnChoices)[number];

const columnsKey = "munui.columns";
const setKey = "munui.set";

/** 지난번에 고른 세트(전체 세트면 `allSets`). 없거나 읽지 못하면 첫 세트다. */
function savedSet(sets: readonly IconSetDefinition[]): string {
  try {
    const saved = localStorage.getItem(setKey);
    if (saved === allSets) return allSets;
    return (sets.find((set) => set.id === saved) ?? sets[0]).id;
  } catch {
    return sets[0].id;
  }
}

/** 지난번에 고른 칸 수. 저장소를 막은 환경에서도 작업창은 열려야 해서 읽지 못하면 4칸이다. */
function savedColumns(): Columns {
  try {
    const saved = Number(localStorage.getItem(columnsKey));
    return columnChoices.find((columns) => columns === saved) ?? 4;
  } catch {
    return 4;
  }
}

export const defaultLook: IconLook = {
  color: "#1f1f1f",
  background: "none",
  backgroundColor: "#ffffff",
};

/** 작업창 하나의 고르기 상태: 세트, 검색어, 세트 값, 모양, 고른 아이콘, 격자 길이. */
export class IconPickerState {
  readonly #sets: readonly IconSetDefinition[];
  readonly #defaults: (set: IconSetDefinition) => OptionValues;

  /** 목록을 받는 세트. 전체 세트에서는 마지막으로 고른 세트가 남는다. */
  setId = $state("");
  /** 세트 하나에서 찾는지, 모든 세트에서 찾는지. */
  scope = $state<"set" | "all">("set");
  query = $state("");
  values = $state<OptionValues>({});
  look = $state<IconLook>({ ...defaultLook });
  selected = $state<string | null>(null);
  limit = $state(pageSize);
  columns = $state<Columns>(savedColumns());

  /** 고른 칸의 세트와 아이콘 이름. 전체 세트에서는 `세트/아이콘`을 나눈다. */
  readonly #picked = $derived.by(() => {
    if (!this.selected) return null;
    if (this.scope === "all") return splitKey(this.selected);
    return { setId: this.setId, name: this.selected };
  });
  /** 지금 설정과 넣기가 따르는 세트: 전체 세트에서 칸을 골랐으면 그 칸의 세트다. */
  readonly set = $derived.by(() => {
    const id = this.#picked?.setId ?? this.setId;
    return this.#sets.find((set) => set.id === id) ?? this.#sets[0];
  });
  /** 고른 아이콘의 세트와 이름. 고르지 않았으면 null. */
  get picked(): { setId: string; name: string } | null {
    return this.#picked;
  }
  readonly svgUrl = $derived(this.#picked ? this.set.svgUrl(this.#picked.name, this.values) : null);

  constructor(
    sets: readonly IconSetDefinition[],
    defaults: (set: IconSetDefinition) => OptionValues,
  ) {
    this.#sets = sets;
    this.#defaults = defaults;
    const saved = savedSet(sets);
    this.scope = saved === allSets ? "all" : "set";
    this.setId = saved === allSets ? sets[0].id : saved;
    this.values = defaults(this.set);
  }

  /** 세트를 고른다. `values`(세트 고르기에서 거른 디자인의 값)가 있으면 기본값 위에 얹는다. */
  chooseSet = (id: string, values: OptionValues = {}): void => {
    if (id === allSets) {
      this.scope = "all";
      this.selected = null;
      this.limit = pageSize;
      this.#remember(allSets);
      return;
    }
    const set = this.#sets.find((candidate) => candidate.id === id);
    if (!set) return;
    if (this.scope === "all") {
      this.scope = "set";
      this.selected = null;
      this.limit = pageSize;
      this.setId = set.id;
      this.values = { ...this.#defaults(set), ...values };
      this.#remember(set.id);
      return;
    }
    if (set.id === this.setId) {
      this.values = { ...this.values, ...values };
      return;
    }
    this.setId = set.id;
    this.values = { ...this.#defaults(set), ...values };
    this.selected = null;
    this.limit = pageSize;
    this.#remember(set.id);
  };

  #remember(id: string): void {
    try {
      localStorage.setItem(setKey, id);
    } catch {
      // 저장하지 못해도 이번 작업창에서는 고른 세트로 보인다.
    }
  }

  search = (query: string): void => {
    this.query = query;
    this.limit = pageSize;
  };

  setOption = (key: string, value: OptionValue): void => {
    this.values = { ...this.values, [key]: value };
  };

  setLook = (change: Partial<IconLook>): void => {
    this.look = { ...this.look, ...change };
  };

  /** 칸을 고른다. 전체 세트에서 다른 세트의 칸을 고르면 그 세트의 기본값으로 바꾼다. */
  select = (name: string): void => {
    const before = this.set.id;
    this.selected = name;
    if (this.scope === "all" && this.set.id !== before) this.values = this.#defaults(this.set);
  };

  /**
   * 기록의 아이콘을 그때의 세트 값으로 다시 고른다. 전체 세트에서는 전체 세트에 머물고, 세트 하나에서는 그 세트로
   * 옮긴다. 검색어는 그대로 두어 격자가 바뀌지 않게 한다.
   */
  restore = (setId: string, name: string, values: OptionValues): void => {
    const set = this.#sets.find((candidate) => candidate.id === setId);
    if (!set) return;
    if (this.scope === "all") {
      this.selected = crossKey(set.id, name);
    } else {
      this.chooseSet(set.id);
      this.selected = name;
    }
    this.values = { ...this.#defaults(set), ...values };
  };

  setColumns = (columns: Columns): void => {
    this.columns = columns;
    try {
      localStorage.setItem(columnsKey, String(columns));
    } catch {
      // 저장하지 못해도 이번 작업창에서는 고른 칸 수로 보인다.
    }
  };

  more = (): void => {
    this.limit += pageSize;
  };

  /**
   * 고른 아이콘에 지금 모양을 입힌 SVG. 고르지 않았거나 받지 못했으면 null이다. 주소와 모양은 `await` 앞에서 읽어
   * 둘 중 하나가 바뀌면 다시 만든다.
   */
  composed = async (): Promise<string | null> => {
    const url = this.svgUrl;
    const look = this.look;
    if (!url) return null;
    try {
      return composeSvg(await fetchSvg(url), look);
    } catch {
      return null;
    }
  };
}
