// 등록된 아이콘 세트마다 원본에서 목록을 받아 `static/sets/<세트>.json`을 만든다. `vp run sets`로 돈다.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type {
  BaseIndex,
  IconCatalog,
  IconEntry,
  TermsIndex,
} from "../src/lib/entities/icon-set/index.js";
import {
  flagSet,
  iconifySpecs,
  iconSets,
  normalizeText,
  shardCount,
  shardOf,
} from "../src/lib/entities/icon-set/index.js";
import { languages as officeLanguages } from "../src/lib/shared/i18n/lib/locale.util.ts";
import { addLocal, borrowFromMaterial, type LocalEntry } from "./sources/borrow.ts";
import { flagEntries, flagSource, writeFlagFiles } from "./sources/flags.ts";
import * as iconify from "./sources/iconify.ts";
import { pickSamples } from "./sources/samples.ts";
import type { SetSamples } from "../src/lib/entities/icon-set/index.js";
import * as materialSymbols from "./sources/material-symbols.ts";

/** 원본 하나: 주소와, 받은 글을 목록(아이콘, 그림이 있으면 그림까지)으로 옮기는 함수. */
interface Source {
  url: string;
  /** 함께 받아 parse에 넘길 다른 주소들(같은 세트의 다른 판). */
  more?: string[];
  parse(text: string, more: string[]): Omit<IconCatalog, "set" | "source">;
}

/** 세트 id → 목록 원본. Material Symbols는 Google 메타데이터, 나머지는 Iconify 형식이다. */
const sources: Record<string, Source> = {
  "material-symbols": {
    url: materialSymbols.url,
    parse: (text) => ({ icons: materialSymbols.parse(text) }),
  },
  flags: {
    url: iconify.url(flagSource),
    parse: (text) => ({
      ...iconify.parse(flagSource, text),
      icons: flagEntries(officeLanguages),
    }),
  },
  ...Object.fromEntries(
    iconifySpecs.map((spec) => [
      spec.prefix,
      {
        url: iconify.url(spec),
        more: iconify.mergeUrls(spec),
        parse: (text: string, more: string[]) => iconify.parse(spec, text, more),
      },
    ]),
  ),
};

const out = join(import.meta.dirname, "..", "static", "sets");
await mkdir(out, { recursive: true });
const sourceDir = join(import.meta.dirname, "sources");

/**
 * 언어별 검색어 파일(`sources/<세트>.<언어>.json`, scripts/terms.ts가 만든 것): 세트 id → 언어 → 아이콘 이름 → 검색어.
 * 언어는 Office 표시 언어(`languages`)에 든 것만 본다.
 */
const sourceTerms = new Map<string, Map<string, Record<string, string[]>>>();
for (const name of await readdir(sourceDir)) {
  const match = /^(.+)\.([a-z]{2,3}(?:-[a-z]+)?)\.json$/.exec(name);
  if (!match || !officeLanguages.includes(match[2])) continue;
  const [, setId, language] = match;
  const terms = JSON.parse(await readFile(join(sourceDir, name), "utf8")) as Record<
    string,
    string[]
  >;
  (sourceTerms.get(setId) ?? sourceTerms.set(setId, new Map()).get(setId)!).set(language, terms);
}

/** 먼저 만든 Material Symbols 목록. 다른 세트가 검색어와 인기도를 빌려 간다. */
let material: LocalEntry[] = [];
/** 세트 고르기의 견본. 세트마다 만든 뒤 `samples.json` 하나로 쓴다. */
const samples: Record<string, SetSamples> = {};
/** 모든 세트의 찾기 목록. 지금 세트에 없을 때 다른 세트에 몇 개 있는지 센다. 언어별 검색어는 따로 둔다. */
const index: BaseIndex = {};
/** 언어 → 찾기 목록과 같은 차례의 검색어 앞 넷. */
const termsIndex = new Map<string, TermsIndex>();

/** 한 언어의 검색어를 견주기 좋게 고르고(`normalizeText`) 겹친 것을 뺀다. */
const tidy = (terms: readonly string[]) => [
  ...new Set(terms.map((term) => normalizeText(term).trim()).filter((term) => term !== "")),
];

/** 그림을 이름의 조각(shardOf)별로 `sets/shards/<세트>/<조각>.json`에 나눠 쓴다. 갈래 그림은 기본 이름의 조각에 든다. */
async function writeShards(setId: string, catalog: IconCatalog): Promise<void> {
  const dir = join(out, "shards", setId);
  await mkdir(dir, { recursive: true });
  const shards = Array.from({ length: shardCount }, () => ({
    bodies: {} as Record<string, string>,
    sizes: {} as Record<string, [number, number]>,
  }));
  const bases = catalog.icons.map((icon) => icon.name).sort((a, b) => b.length - a.length);
  for (const [full, body] of Object.entries(catalog.bodies ?? {})) {
    // 가장 긴 기본 이름부터 맞춰 `home-filled`가 `home`의 조각에 들게 한다.
    const base = bases.find((name) => full === name || full.startsWith(`${name}-`)) ?? full;
    const shard = shards[shardOf(base)];
    shard.bodies[full] = body;
    const size = catalog.sizes?.[full];
    if (size) shard.sizes[full] = size;
  }
  await Promise.all(
    shards.map((shard, at) =>
      writeFile(
        join(dir, `${at}.json`),
        JSON.stringify({ bodies: shard.bodies, size: catalog.size, sizes: shard.sizes }),
      ),
    ),
  );
}

for (const set of iconSets) {
  const source = sources[set.id];
  if (!source) throw new Error(`목록 원본이 없는 세트: ${set.id}`);
  const response = await fetch(source.url);
  if (!response.ok) throw new Error(`${set.id}: ${source.url} → ${response.status}`);
  const more = await Promise.all(
    (source.more ?? []).map(async (url) => {
      const extra = await fetch(url);
      if (!extra.ok) throw new Error(`${set.id}: ${url} → ${extra.status}`);
      return extra.text();
    }),
  );
  const parsed = source.parse(await response.text(), more);
  const { icons: parsedIcons, ...parsedDrawings } = parsed;
  // 국기는 모양마다 잘라 파일로 내고, 목록에는 그림을 싣지 않는다.
  if (set.id === flagSet.id) await writeFlagFiles(out, parsedDrawings);
  const drawings = set.id === flagSet.id ? {} : parsedDrawings;
  let icons: LocalEntry[] = parsedIcons;
  if (icons.length === 0) throw new Error(`${set.id}: 아이콘이 하나도 없다`);
  // 언어별 검색어(scripts/terms.ts가 만든 것)가 있으면 합친다.
  for (const [language, terms] of sourceTerms.get(set.id) ?? [])
    // 이름이 `constructor` 같은 아이콘이 객체의 물려받은 속성을 집지 않게 제 속성만 본다.
    for (const icon of icons)
      if (Object.hasOwn(terms, icon.name)) addLocal(icon, language, terms[icon.name]);
  // 골라도 바뀌지 않는 설정 값(scripts/inert.ts가 만든 것)이 있으면 합친다. Iconify 세트는 목록이 이미 안다.
  const inert = JSON.parse(
    await readFile(join(import.meta.dirname, "sources", `${set.id}.inert.json`), "utf8").catch(
      () => "{}",
    ),
  ) as Record<string, IconEntry["inert"]>;
  for (const icon of icons) {
    const entry = Object.hasOwn(inert, icon.name) ? inert[icon.name] : undefined;
    if (entry && Object.keys(entry).length > 0) icon.inert = entry;
  }
  if (set.id === "material-symbols") material = icons;
  // 로고와 깃발은 이름이 상표와 곳 이름이라 낱말 뜻을 빌리지 않는다.
  else if (set.kind !== "logo" && !["flags", "circle-flags"].includes(set.id))
    icons = borrowFromMaterial(material, icons);
  // 목록에는 언어별 검색어를 싣지 않는다. 작업창이 사용자 언어의 파일만 받아 끼운다.
  const catalog: IconCatalog = {
    set: set.id,
    source: source.url,
    icons: icons.map((icon): IconEntry => {
      const plain = { ...icon };
      delete plain.local;
      return plain;
    }),
    ...drawings,
  };
  await writeFile(join(out, `${set.id}.json`), JSON.stringify(catalog));
  const spec = iconifySpecs.find((candidate) => candidate.prefix === set.id);
  index[set.id] = icons.map((icon) => [icon.name, icon.tags.slice(0, 6), icon.popularity]);
  const setLanguages = new Set(icons.flatMap((icon) => Object.keys(icon.local ?? {})));
  for (const language of setLanguages) {
    const local: Record<string, string[]> = {};
    for (const icon of icons) {
      const terms = tidy(icon.local?.[language] ?? []);
      if (terms.length > 0) local[icon.name] = terms;
    }
    await mkdir(join(out, "terms", language), { recursive: true });
    await writeFile(join(out, "terms", language, `${set.id}.json`), JSON.stringify(local));
    const byLanguage = termsIndex.get(language) ?? termsIndex.set(language, {}).get(language)!;
    byLanguage[set.id] = icons.map((icon) =>
      Object.hasOwn(local, icon.name) ? local[icon.name] : [],
    );
  }
  // 전체 세트 검색은 세트 목록을 통째로 받지 않고, 보이는 아이콘이 든 조각만 받는다.
  if (catalog.bodies) await writeShards(set.id, catalog);
  // 세트 고르기는 기본 갈래와 디자인(looks)이 가리키는 갈래로만 견본을 그린다. 다른 갈래 그림은 견본에 싣지 않는다.
  const drawn = new Set([
    spec?.variants?.[0]?.value,
    ...set.looks.map((look) => look.values.style),
  ]);
  samples[set.id] = pickSamples(
    catalog,
    spec?.variants
      ?.filter((variant) => drawn.has(variant.value))
      .map((variant) => variant.suffix) ?? [""],
  );
  const counts = [...setLanguages]
    .sort()
    .map((language) => `${language} ${icons.filter((icon) => icon.local?.[language]).length}`);
  console.log(`${set.id}: 아이콘 ${icons.length}개, 언어별 검색어 ${counts.join(", ") || "없음"}`);
}

await writeFile(join(out, "samples.json"), JSON.stringify(samples));
console.log(`samples.json: 세트 ${Object.keys(samples).length}개의 견본`);
await writeFile(join(out, "index.json"), JSON.stringify(index));
for (const [language, terms] of termsIndex)
  await writeFile(join(out, "terms", language, "index.json"), JSON.stringify(terms));
console.log(`언어별 검색어: ${[...termsIndex.keys()].sort().join(", ")}`);
