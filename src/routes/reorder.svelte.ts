interface Order {
  /** 보이는 차례대로의 칸. */
  keys: string[];
  /** `key`를 `before` 앞으로. null이면 맨 뒤다. 없으면 순서를 바꾸지 못한다. */
  onMove: ((key: string, before: string | null) => void) | undefined;
}

/** 격자의 칸을 끌거나 Alt+화살표로 옮겨 순서를 바꾼다. 옮기는 일은 `onMove`에 맡긴다. */
export class Reorder {
  readonly #read: () => Order;
  /** 끄는 중인 칸. */
  dragged = $state<string | null>(null);
  /** 놓일 자리: 이 칸의 앞이나 뒤. */
  over = $state<{ key: string; after: boolean } | null>(null);

  constructor(read: () => Order) {
    this.#read = read;
  }

  /** 칸(li)에 펼쳐 넣는 속성. 순서를 바꿀 수 없는 격자면 비어 있다. */
  cell = (key: string) => {
    if (!this.#read().onMove) return {};
    return {
      draggable: true,
      ondragstart: (event: DragEvent) => {
        this.dragged = key;
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", key);
        }
      },
      ondragover: (event: DragEvent) => {
        if (this.dragged === null) return;
        event.preventDefault();
        const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const after = event.clientX > box.left + box.width / 2;
        if (this.over?.key !== key || this.over.after !== after) this.over = { key, after };
      },
      ondrop: (event: DragEvent) => {
        event.preventDefault();
        this.#drop();
      },
      ondragend: () => this.#end(),
    };
  };

  /** 놓일 자리의 선을 칸의 어느 쪽에 그을지. */
  mark = (key: string): "before" | "after" | null =>
    this.over?.key === key && this.dragged !== key ? (this.over.after ? "after" : "before") : null;

  /** 한 칸을 `step`만큼 옮긴다. 옮긴 뒤의 자리, 옮기지 못하면 null. */
  nudge = (key: string, step: number): number | null => {
    const { keys, onMove } = this.#read();
    const from = keys.indexOf(key);
    const to = Math.min(Math.max(from + step, 0), keys.length - 1);
    if (!onMove || from < 0 || to === from) return null;
    onMove(key, to > from ? (keys[to + 1] ?? null) : keys[to]);
    return to;
  };

  #drop(): void {
    const { keys, onMove } = this.#read();
    const { dragged, over } = this;
    this.#end();
    if (!dragged || !over || over.key === dragged) return;
    const rest = keys.filter((key) => key !== dragged);
    onMove?.(dragged, over.after ? (rest[rest.indexOf(over.key) + 1] ?? null) : over.key);
  }

  #end(): void {
    this.dragged = null;
    this.over = null;
  }
}
