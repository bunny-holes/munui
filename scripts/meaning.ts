// 뜻 표를 만든다: `sources/meaning/*.txt`(한 줄이 `영어|한국어,…|일본어,…`)를 모아 언어마다 `static/sets/meaning/<언어>.json`
// 하나로 낸다. 작업창은 사용자 언어의 것만 받는다. 파일은 이름 순으로 읽고, 같은 낱말이 두 번 나오면 앞의 것을 쓴다. 갈래마다 다르게 적힌 흔한 낱말은 `00-fixed.txt`에 적어 정한다. 영어
// 자리가 `-`인 줄은 찾는 데 도움이 되지 않아 버리는 말이다.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { rowsOf, squeeze } from "../src/lib/shared/meaning/lib/meaning.util.ts";

const languages = ["ko", "ja"];
const root = join(import.meta.dirname, "..");
const sources = join(import.meta.dirname, "sources", "meaning");
const out = join(root, "static", "sets", "meaning");

const files = (await readdir(sources)).filter((name) => name.endsWith(".txt")).sort();
const rows = (
  await Promise.all(files.map((name) => readFile(join(sources, name), "utf8")))
).flatMap(rowsOf);

await mkdir(out, { recursive: true });
for (const [at, language] of languages.entries()) {
  const seen = new Set<string>();
  const table: Record<string, string[]> = {};
  for (const { english, local } of rows)
    for (const word of local[at] ?? []) {
      const key = squeeze(word);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      (table[english] ??= []).push(key);
    }
  await writeFile(join(out, `${language}.json`), JSON.stringify(table));
  console.log(`뜻 표 ${language}: ${seen.size}개`);
}
