import { describe, expect, it } from "vite-plus/test";
import { forgetAiSet, saveAiSet, savedAiSetLimit, savedAiSets } from "./library.util.js";

function memory(): Pick<Storage, "getItem" | "setItem"> {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  };
}

const set = (n: number) => ({
  id: `AbCdEf${String(n).padStart(6, "0")}`,
  topic: `주제 ${n}`,
  style: "glyph" as const,
});

describe("기억하는 AI 세트", () => {
  it("새것을 맨 위에 두고 같은 세트는 위로 올리며 한도를 넘으면 오래된 것을 잊는다", () => {
    const storage = memory();
    saveAiSet(set(1), storage);
    saveAiSet(set(2), storage);
    expect(saveAiSet(set(1), storage).map((item) => item.topic)).toEqual(["주제 1", "주제 2"]);
    for (let n = 3; n <= savedAiSetLimit + 5; n++) saveAiSet(set(n), storage);
    expect(savedAiSets(storage)).toHaveLength(savedAiSetLimit);
    expect(forgetAiSet(set(savedAiSetLimit + 5).id, storage)).toHaveLength(savedAiSetLimit - 1);
  });

  it("틀린 저장 값은 버린다", () => {
    const storage = memory();
    storage.setItem(
      "munui.ai-sets",
      '[{"id":"bad"},{"id":"AbCdEf000001","topic":"t","style":"color"}]',
    );
    expect(savedAiSets(storage)).toEqual([{ id: "AbCdEf000001", topic: "t", style: "color" }]);
    storage.setItem("munui.ai-sets", "{not json");
    expect(savedAiSets(storage)).toEqual([]);
  });
});
