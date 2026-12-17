import { describe, expect, it } from "vite-plus/test";
import { clientKey } from "./client.util.js";
import { isClientKey } from "./suggestion.util.js";

function memory(): Pick<Storage, "getItem" | "setItem"> & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

describe("clientKey", () => {
  it("처음에 만들어 기억하고, 그 뒤로는 같은 열쇠를 준다", () => {
    const storage = memory();
    const first = clientKey(storage);
    expect(isClientKey(first)).toBe(true);
    expect(clientKey(storage)).toBe(first);
  });

  it("기억한 값이 열쇠 모양이 아니면 새로 만든다", () => {
    const storage = memory();
    storage.setItem("munui:client", "누군가 넣은 값");
    expect(isClientKey(clientKey(storage))).toBe(true);
  });

  it("저장소가 없어도 열쇠를 준다", () => {
    expect(isClientKey(clientKey(null))).toBe(true);
  });
});
