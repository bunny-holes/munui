import {
  browserStorage,
  read,
  write,
  type Store,
} from "../../../shared/storage/lib/storage.util.js";
import { isClientKey } from "./suggestion.util.js";

const storageKey = "munui:client";

/**
 * 이 작업창(브라우저)의 열쇠. 처음 부를 때 무작위로 만들어 localStorage에 두고, 그 뒤로는 같은 것을 돌려준다.
 * 가입 없이 "내 건의"를 다시 보게 하는 데만 쓴다. 저장소를 쓸 수 없으면 이번 창에서만 쓰는 열쇠를 준다.
 */
export function clientKey(storage: Store | null = browserStorage()): string {
  const saved = read(storageKey, storage);
  if (isClientKey(saved)) return saved;
  const made = crypto.randomUUID();
  write(storageKey, made, storage);
  return made;
}
