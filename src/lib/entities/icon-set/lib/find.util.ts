// MCP와 그림 주소가 쓰는 낱말 찾기 표. 작업창은 목록을 통째로 받아 기기에서 찾지만, Worker는 요청마다 쓸 수 있는 계산이 적어
// 낱말별로 미리 찾아 둔 답(`static/sets/find/<조각>.json`)만 읽는다. 표는 `scripts/find.ts`가 만든다.
import { ideasOf } from "./icon-ideas.js";
import { normalizeText, searchTerms } from "./search.util.js";

/** 한 줄: `세트/아이콘`, 맞는 정도, 인기도. */
export type Posting = [key: string, score: number, popularity: number];
/** 낱말 → 맞는 아이콘. 잘 맞는 것부터다. */
export type FindShard = Record<string, Posting[]>;

export const findShardCount = 1024;
/** 한 낱말에 남기는 아이콘 수. */
export const postingLimit = 1200;

/** 맞는 정도: 이름이 통째로, 이름의 낱말, 영어 검색어, 사용자 언어의 첫 검색어, 다른 검색어, 그 안의 낱말. */
export const scores = { whole: 100, name: 60, tag: 20, first: 90, term: 70, part: 50 } as const;

/** 낱말이 드는 조각 번호. */
export function findShardOf(word: string): number {
  let hash = 5381;
  for (const letter of word) hash = (hash * 33 + letter.codePointAt(0)!) >>> 0;
  return hash % findShardCount;
}

export const asciiWords = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** 낱말들을 조각에서 찾아 주는 것. 없는 낱말은 빈 목록이다. */
export type Lookup = (words: readonly string[]) => Promise<ReadonlyMap<string, Posting[]>>;

/** 맞은 아이콘 하나. */
export interface Hit {
  key: string;
  score: number;
}

/** 여러 낱말에 모두 맞는 아이콘과 그 평균 점수. */
function together(lists: Posting[][]): Map<string, { score: number; popularity: number }> {
  const [first, ...rest] = lists.map(
    (list) => new Map(list.map(([key, score, popularity]) => [key, { score, popularity }])),
  );
  if (!first) return new Map();
  for (const [key, row] of first) {
    const others = rest.map((list) => list.get(key));
    if (others.some((other) => !other)) first.delete(key);
    else
      row.score = (row.score + others.reduce((sum, other) => sum + other!.score, 0)) / lists.length;
  }
  return first;
}

/**
 * 말 하나로 찾는다. 친 말에 바로 맞는 것을 앞에, 영어로 옮긴 뜻(`english`)과 그 뜻으로 흔히 그리는 물건을 그 뒤에 둔다.
 * `set`이 있으면 그 세트에서만 찾는다. 이름이 같은 아이콘은 세트마다 하나씩 나오므로 처음 것들을 먼저 놓는다.
 */
export async function findIcons(
  query: string,
  { english, set, limit }: { english: string | null; set: string | null; limit: number },
  lookup: Lookup,
): Promise<Hit[]> {
  const direct = searchTerms(query);
  const ideas = (english ? ideasOf(english) : [])
    .slice(0, 10)
    .map(asciiWords)
    .filter((words) => words.length > 0);
  if (direct.length === 0) return [];
  const found = await lookup([...new Set([...direct, ...ideas.flat()])]);
  const of = (word: string) =>
    (found.get(word) ?? []).filter(([key]) => !set || key.startsWith(`${set}/`));

  const best = new Map<string, { score: number; popularity: number }>();
  const keep = (rows: ReturnType<typeof together>, toScore: (score: number) => number) => {
    for (const [key, { score, popularity }] of rows) {
      const next = toScore(score);
      if (next > (best.get(key)?.score ?? 0)) best.set(key, { score: next, popularity });
    }
  };
  keep(together(direct.map(of)), (score) => score);
  // 옮긴 말은 바로 맞은 것보다 뒤에, 앞에 적힌 뜻일수록 앞에 둔다.
  ideas.forEach((words, at) => keep(together(words.map(of)), (score) => score / 2.2 - at * 2));

  const rows = [...best]
    .map(([key, row]) => ({ key, ...row }))
    .sort((a, b) => b.score - a.score || b.popularity - a.popularity);
  const seen = new Set<string>();
  const [unique, same] = [[] as typeof rows, [] as typeof rows];
  for (const row of rows) {
    const name = row.key.slice(row.key.indexOf("/") + 1);
    (seen.has(name) ? same : unique).push(row);
    seen.add(name);
  }
  return [...unique, ...same].slice(0, limit).map(({ key, score }) => ({ key, score }));
}

/** 아이콘 하나가 드는 낱말과 점수. */
export function wordsOf(
  name: string,
  tags: readonly string[],
  local: readonly string[],
): Map<string, number> {
  const words = new Map<string, number>();
  const add = (word: string, score: number) => {
    if (word && score > (words.get(word) ?? 0)) words.set(word, score);
  };
  const parts = asciiWords(name);
  for (const part of parts) add(part, parts.length === 1 ? scores.whole : scores.name);
  for (const word of tags.flatMap(asciiWords)) add(word, scores.tag);
  local.forEach((term, at) => {
    const text = normalizeText(term);
    add(text, at === 0 ? scores.first : scores.term);
    if (text.includes(" ")) for (const part of text.split(" ")) add(part, scores.part);
  });
  return words;
}
