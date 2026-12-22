import {
  browserStorage,
  readList,
  writeList,
  type Store,
} from "../../../shared/storage/lib/storage.util.js";
import { isAiSetId } from "./ai-set.util.js";
import type { SavedAiSet } from "../model/types.js";

const storageKey = "munui.ai-sets";
/** 기억하는 세트 수. 넘으면 오래된 것부터 잊는다. */
export const savedAiSetLimit = 30;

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
export function savedAiSets(storage: Store | null = browserStorage()): SavedAiSet[] {
  return readList(storageKey, savedAiSetLimit, isSaved, storage);
}

/** 세트를 목록 맨 위에 둔다. 이미 있으면 위로 올린다. */
export function saveAiSet(
  item: SavedAiSet,
  storage: Store | null = browserStorage(),
): SavedAiSet[] {
  const { id, topic, style } = item;
  const rest = savedAiSets(storage).filter((saved) => saved.id !== id);
  return writeList(storageKey, [{ id, topic, style }, ...rest].slice(0, savedAiSetLimit), storage);
}

/** 세트를 목록에서 뺀다. 서버의 세트는 그대로다. */
export function forgetAiSet(id: string, storage: Store | null = browserStorage()): SavedAiSet[] {
  return writeList(
    storageKey,
    savedAiSets(storage).filter((saved) => saved.id !== id),
    storage,
  );
}
