// 아이콘마다 "골라도 모양이 바뀌지 않는 설정 값"을 찾아 `scripts/sources/<세트>.inert.json`에 적는다. 예: Material
// Symbols의 search는 Sharp가 Outlined와 같은 파일이고, add는 채움을 켜도 같다. 작업창은 고른 아이콘에서 이런 값을
// 빼고 보인다. 설정(넣기 판 밖)의 값마다 기본값과 SVG를 받아 견주고, 받지 못한 값(404)도 쓸 수 없으니 넣는다.
// `vp run sets` 뒤에 `vp run inert`로 돈다. 이미 적힌 아이콘은 건너뛴다.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { IconCatalog, OptionValue } from "../src/lib/entities/icon-set/index.js";
import { defaultValues, iconSets } from "../src/lib/entities/icon-set/index.js";

const parallel = 24;
const root = join(import.meta.dirname, "..");

async function body(url: string): Promise<string | null> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return response.text();
    if (response?.status === 404) return null;
    await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
  }
  throw new Error(`받지 못함: ${url}`);
}

for (const set of iconSets) {
  // 그림을 목록에 실은 세트(Iconify)는 목록이 이미 갈래마다 있고 없음을 안다. 바깥에서 받는 세트만 견준다.
  if (!set.svgUrl("x", defaultValues(set)).startsWith("http")) continue;
  const catalog = JSON.parse(
    await readFile(join(root, "static", "sets", `${set.id}.json`), "utf8"),
  ) as IconCatalog;
  const outPath = join(root, "scripts", "sources", `${set.id}.inert.json`);
  const known: Record<string, Record<string, OptionValue[]>> = JSON.parse(
    await readFile(outPath, "utf8").catch(() => "{}"),
  );
  const defaults = defaultValues(set);
  /** 견줄 값: 넣기 판 밖 설정의 기본값이 아닌 값들. */
  const trials: [string, OptionValue][] = set.options
    .filter((option) => !(option.kind === "choice" && option.placement === "panel"))
    .flatMap((option): [string, OptionValue][] =>
      option.kind === "choice"
        ? option.choices
            .filter((choice) => choice.value !== option.default)
            .map((choice): [string, OptionValue] => [option.key, choice.value])
        : [[option.key, !option.default]],
    );
  const todo = catalog.icons.filter((icon) => !(icon.name in known));
  console.log(`${set.id}: ${todo.length}개를 견준다 (값 ${trials.length}개씩)`);

  let done = 0;
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: parallel }, async () => {
      for (let icon = queue.shift(); icon; icon = queue.shift()) {
        const base = await body(set.svgUrl(icon.name, defaults));
        const inert: Record<string, OptionValue[]> = {};
        for (const [key, value] of trials) {
          const svg = await body(set.svgUrl(icon.name, { ...defaults, [key]: value }));
          if (svg === null || svg === base) (inert[key] ??= []).push(value);
        }
        known[icon.name] = inert;
        if (++done % 500 === 0) console.log(`${done}/${todo.length}`);
      }
    }),
  );
  const sorted = Object.fromEntries(Object.entries(known).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(outPath, `${JSON.stringify(sorted)}\n`);
  const count = (key: string, value: OptionValue) =>
    Object.values(known).filter((entry) => entry[key]?.includes(value)).length;
  for (const [key, value] of trials)
    console.log(`  ${key}=${String(value)}: ${count(key, value)}개에서 바뀌지 않음`);
}
