import type { AiStyle } from "#lib/entities/ai-set/index.js";

/** AI로 그려 넣거나 복사한 아이콘 하나. 단색은 SVG 글, 컬러는 PNG data URL이다. 이 기기에만 둔다. */
export interface MyAiIcon {
  id: string;
  /** 그린 검색어. */
  name: string;
  style: AiStyle;
  svg: string | null;
  png: string | null;
}

const myAiKey = "munui.ai-icons";

/** 남기는 수. 컬러 PNG는 장마다 수십 KB라 저장소(5MB 남짓)를 넘지 않게 적게 둔다. */
export const myAiLimit = 24;

function isIcon(value: unknown): value is MyAiIcon {
  const item = value as Partial<MyAiIcon> | null;
  return (
    typeof item === "object" &&
    item !== null &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    (item.style === "glyph" || item.style === "color") &&
    (typeof item.svg === "string" || typeof item.png === "string")
  );
}

function saved(): MyAiIcon[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(myAiKey) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isIcon).slice(0, myAiLimit) : [];
  } catch {
    return [];
  }
}

function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 내 AI 아이콘: 찾기 탭에서 AI로 그려 넣거나 복사한 그림. 작업창 기록처럼 새것부터이고, 같은 그림은 하나만 남아 맨
 * 앞으로 온다. 서버에는 남지 않으므로 여기서 지우면 다시 받을 수 없다.
 */
export class MyAiIcons {
  items = $state<MyAiIcon[]>(saved());

  add = (icon: Omit<MyAiIcon, "id">): MyAiIcon => {
    const same = this.items.find((item) => item.svg === icon.svg && item.png === icon.png);
    const kept = { ...icon, id: same?.id ?? newId() };
    this.items = [kept, ...this.items.filter((item) => item.id !== kept.id)].slice(0, myAiLimit);
    this.#save();
    return kept;
  };

  remove = (id: string): void => {
    this.items = this.items.filter((item) => item.id !== id);
    this.#save();
  };

  clear = (): void => {
    this.items = [];
    this.#save();
  };

  /** 저장소가 차면 오래된 것부터 빼며 다시 넣는다. 그래도 안 되면 이번 작업창에서만 보인다. */
  #save(): void {
    for (let keep = this.items.length; keep >= 0; keep--) {
      try {
        localStorage.setItem(myAiKey, JSON.stringify(this.items.slice(0, keep)));
        return;
      } catch {
        // 한 줄 줄여 다시 넣는다.
      }
    }
  }
}
