import type { Photo, PhotoSource } from "../model/types.js";

/**
 * 담아 둔 그림을 브라우저가 매번 다시 묻는 곳. Pixabay는 하루 두라면서 이미 며칠 지난 것으로 답하고, Wikimedia는 기한을 주지
 * 않는다. 둘 다 짧은 사이에 많이 받으면 429로 막는다.
 */
const rechecked: ReadonlySet<PhotoSource> = new Set(["pixabay", "wikimedia"]);
/** 막혔을 때 다시 받기까지 기다리는 시간(ms). */
const waits = [2_000, 6_000, 15_000];

/** 격자의 작은 그림을 넣는다. 다시 묻는 곳의 것은 보일 때가 되면 받되, 브라우저에 담아 둔 것이 있으면 묻지 않고 쓴다. */
export const thumbnail =
  ({ source, thumb }: Photo) =>
  (img: HTMLImageElement): (() => void) | void => {
    if (!rechecked.has(source) || !thumb.startsWith("https:")) {
      img.src = thumb;
      return;
    }
    const gone = new AbortController();
    const load = async (): Promise<void> => {
      for (const wait of [...waits, 0]) {
        try {
          const response = await fetch(thumb, { cache: "force-cache", signal: gone.signal });
          if (response.ok) {
            const url = URL.createObjectURL(await response.blob());
            const drop = () => URL.revokeObjectURL(url);
            img.addEventListener("load", drop, { once: true });
            img.addEventListener("error", drop, { once: true });
            img.src = url;
            return;
          }
        } catch {
          // 끊겼거나 막혔다. 아래에서 기다렸다가 다시 받는다.
        }
        if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
        if (gone.signal.aborted) return;
      }
      img.src = thumb;
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        void load();
      },
      { root: img.closest("main"), rootMargin: "400px 0px" },
    );
    observer.observe(img);
    return () => {
      observer.disconnect();
      gone.abort();
    };
  };
