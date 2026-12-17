import { isClientKey } from "./suggestion.util.js";

const storageKey = "munui:client";

/**
 * 이 작업창(브라우저)의 열쇠. 처음 부를 때 무작위로 만들어 localStorage에 두고, 그 뒤로는 같은 것을 돌려준다.
 * 가입 없이 "내 건의"를 다시 보게 하는 데만 쓴다. 저장소를 쓸 수 없으면 이번 창에서만 쓰는 열쇠를 준다.
 */
export function clientKey(
  storage: Pick<Storage, "getItem" | "setItem"> | null = safeStorage(),
): string {
  const saved = storage?.getItem(storageKey);
  if (isClientKey(saved)) return saved;
  const made = crypto.randomUUID();
  try {
    storage?.setItem(storageKey, made);
  } catch {
    // 저장이 막힌 창이면 이번 창에서만 쓴다.
  }
  return made;
}

function safeStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}
