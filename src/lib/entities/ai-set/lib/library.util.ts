import { isAiSetId } from "./ai-set.util.js";
import type { SavedAiSet } from "../model/types.js";

const storageKey = "munui.ai-sets";
/** 기억하는 세트 수. 넘으면 오래된 것부터 잊는다. */
export const savedAiSetLimit = 30;

type Store = Pick<Storage, "getItem" | "setItem">;

function safeStorage(): Store | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function isSaved(value: unknown): value is SavedAiSet {
  const item = value as Partial<SavedAiSet> | null;
  return (
    typeof item === "object" &&
    item !== null &&
    isAiSetId(item.id) &&
    typeof item.topic === "string" &&
    (item.style === "glyph" || item.style === "color")
  );
}

/** 작업창이 기억하는 AI 세트. 새것부터. 읽지 못하면 빈 목록이다. */
export function savedAiSets(storage: Store | null = safeStorage()): SavedAiSet[] {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(storageKey) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isSaved) : [];
  } catch {
    return [];
  }
}

function store(items: SavedAiSet[], storage: Store | null): SavedAiSet[] {
  try {
    storage?.setItem(storageKey, JSON.stringify(items));
  } catch {
    // 저장하지 못해도 이번 창에서는 목록에 보인다.
  }
  return items;
}

/** 세트를 목록 맨 위에 둔다. 이미 있으면 위로 올린다. */
export function saveAiSet(item: SavedAiSet, storage: Store | null = safeStorage()): SavedAiSet[] {
  const { id, topic, style } = item;
  const rest = savedAiSets(storage).filter((saved) => saved.id !== id);
  return store([{ id, topic, style }, ...rest].slice(0, savedAiSetLimit), storage);
}

/** 세트를 목록에서 뺀다. 서버의 세트는 그대로다. */
export function forgetAiSet(id: string, storage: Store | null = safeStorage()): SavedAiSet[] {
  return store(
    savedAiSets(storage).filter((saved) => saved.id !== id),
    storage,
  );
}
