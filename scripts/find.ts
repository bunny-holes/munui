// 낱말 찾기 표(`static/sets/find/<조각>.json`)를 만든다. `vp run sets`가 세트 목록을 만든 뒤에 돈다. Worker의 MCP가 읽는다.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { BaseIndex, TermsIndex } from "../src/lib/entities/icon-set/index.js";
import {
  findShardCount,
  findShardOf,
  postingLimit,
  wordsOf,
  type FindShard,
  type Posting,
} from "../src/lib/entities/icon-set/lib/find.util.ts";

const sets = join(import.meta.dirname, "..", "static", "sets");
const out = join(sets, "find");
const json = async <T>(...path: string[]) =>
  JSON.parse(await readFile(join(sets, ...path), "utf8")) as T;

/** 표에 싣는 언어. 뜻 표가 있는 언어와 같다. */
const languages = ["ko", "ja"];
const index = await json<BaseIndex>("index.json");
const terms = await Promise.all(
  languages.map((language) => json<TermsIndex>("terms", language, "index.json")),
);

const table = new Map<string, Posting[]>();
for (const [setId, rows] of Object.entries(index))
  for (const [at, [name, tags, popularity]] of rows.entries()) {
    const local = terms.map((language) => language[setId]?.[at] ?? []);
    const words = new Map(wordsOf(name, tags, []));
    for (const list of local)
      for (const [word, score] of wordsOf("", [], list))
        words.set(word, Math.max(score, words.get(word) ?? 0));
    for (const [word, score] of words) {
      const list = table.get(word) ?? table.set(word, []).get(word)!;
      list.push([`${setId}/${name}`, score, Math.round(popularity)]);
    }
  }

const shards = Array.from({ length: findShardCount }, (): FindShard => ({}));
for (const [word, list] of table)
  shards[findShardOf(word)][word] = list
    .sort((a, b) => b[1] - a[1] || b[2] - a[2])
    .slice(0, postingLimit);

await mkdir(out, { recursive: true });
let largest = 0;
await Promise.all(
  shards.map((shard, at) => {
    const text = JSON.stringify(shard);
    largest = Math.max(largest, text.length);
    return writeFile(join(out, `${at}.json`), text);
  }),
);
console.log(
  `낱말 찾기 표: 낱말 ${table.size}개, 조각 ${findShardCount}개, 가장 큰 조각 ${Math.round(largest / 1024)}KB`,
);
