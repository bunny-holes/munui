/** 보이는 화면 아래로 미리 채워 둘 화면 수. */
export const aheadScreens = 10;
/** 한꺼번에 받는 그림 수. 많이 앞서 받되 한 번에 몰아 받아 제공처를 괴롭히지 않는다. */
const together = 12;

type Options = {
  /** 지금 있는 칸 수. */
  count: number;
  /** 뒤에 더 있으면 다음 묶음을 부르는 일. 없으면 null. */
  more: (() => void) | null;
  /** 앞서 채울 화면 수. */
  screens?: number;
};

/**
 * 끊기지 않는 무한 스크롤. 목록이 아래로 몇 화면만큼 차 있도록 다음 묶음을 미리 부르고, 그 안의 그림을 위에서부터 몇 장씩 이어
 * 받는다. 목록에 `{@attach ahead.watch}`를 달고, `ahead.eager`보다 앞선 칸의 그림은 `loading="eager"`로 둔다. 스크롤하는
 * 곳은 목록을 감싼 `main`이다.
 */
export class ScrollAhead {
  readonly #options: () => Options;
  /** 앞서 채울 자리에 드는 칸 수. */
  #reach = $state(0);
  /** 받기를 마친 그림 수. */
  #settled = $state(0);
  /** 이 차례보다 앞선 칸의 그림은 기다리지 않고 받는다. */
  readonly eager = $derived(Math.min(this.#settled + together, this.#reach));

  constructor(options: () => Options) {
    this.#options = options;
  }

  watch = (list: HTMLElement): (() => void) => {
    const scroller = list.closest("main") ?? document.documentElement;
    const done = new WeakSet<Element>();
    const check = () => {
      const { count, more, screens = aheadScreens } = this.#options();
      const view = scroller.clientHeight;
      // 다른 탭에 가려 있으면 높이가 없다. 다시 보일 때 ResizeObserver가 부른다.
      if (view === 0) return;
      const { scrollTop, scrollHeight } = scroller;
      const bottom = scrollTop + view * (screens + 1);
      this.#reach = Math.ceil((bottom / scrollHeight) * count);
      if (bottom > scrollHeight) more?.();
    };
    const settle = (event: Event) => {
      done.add(event.target as Element);
      this.#settled = [...list.querySelectorAll("img")].filter((image) => done.has(image)).length;
    };
    // 묶음이 늘면 목록의 키가 자라므로, 아직 모자라면 이어서 부르게 된다.
    const sizes = new ResizeObserver(check);
    sizes.observe(list);
    sizes.observe(scroller);
    scroller.addEventListener("scroll", check, { passive: true });
    // load와 error는 위로 올라오지 않아 내려갈 때 듣는다.
    list.addEventListener("load", settle, true);
    list.addEventListener("error", settle, true);
    return () => {
      sizes.disconnect();
      scroller.removeEventListener("scroll", check);
      list.removeEventListener("load", settle, true);
      list.removeEventListener("error", settle, true);
    };
  };
}
