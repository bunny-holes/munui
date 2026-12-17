import type { IconEntry } from "../model/types.js";

/** 검색어를 낱말로 나눈다. 밑줄과 하이픈은 띄어쓰기로 본다. */
export function searchTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter((term) => term !== "");
}

const hangul = /[가-힣ㄱ-ㅎ]/;

/**
 * 한글 낱말이 한글 검색어에 맞는 정도. 같으면 가장 높고, 앞이 같으면("저" → 저장) 그다음, 검색어 안에 들면("저장하기"의
 * 저장, "빨간집"의 집) 그다음이다. 한 글자 검색어는 낱말 안에 들기만 해서는 너무 많이 걸려 앞이 같을 때까지만 본다.
 */
function koScore(icon: IconEntry, term: string): number {
  const ko = icon.ko;
  if (!ko) return 0;
  if (ko[0] === term) return 90;
  if (ko.includes(term)) return 70;
  if (ko.some((word) => word.split(" ").includes(term))) return 50;
  if (ko.some((word) => word.startsWith(term))) return 35;
  if (term.length >= 2 && ko.some((word) => word.includes(term))) return 20;
  if (ko.some((word) => word.length >= 2 && term.includes(word))) return 15;
  return 0;
}

function termScore(icon: IconEntry, term: string): number {
  if (hangul.test(term)) return koScore(icon, term);
  const words = icon.name.split(/[_-]/);
  if (icon.name === term) return 100;
  if (words.includes(term)) return 60;
  if (icon.name.startsWith(term)) return 50;
  if (icon.name.includes(term)) return 30;
  if (icon.tags.some((tag) => tag.toLowerCase() === term)) return 20;
  if (icon.tags.some((tag) => tag.toLowerCase().startsWith(term))) return 10;
  return 0;
}

/**
 * 한글 낱말은 한글 검색어(`ko`)에, 영어 낱말은 이름과 영어 검색어에 맞춘다. 섞어 쳐도 된다.
 * 모든 낱말이 이름이나 검색어에 맞는 아이콘만 남기고, 맞은 정도가 높은 순, 같으면 많이 쓰이는 순으로 둔다.
 * 빈 검색어는 많이 쓰이는 순 전체다.
 */
export function searchIcons(icons: readonly IconEntry[], query: string): IconEntry[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [...icons].sort((a, b) => b.popularity - a.popularity);

  const scored: { icon: IconEntry; score: number }[] = [];
  for (const icon of icons) {
    let score = 0;
    for (const term of terms) {
      const s = termScore(icon, term);
      if (s === 0) {
        score = 0;
        break;
      }
      score += s;
    }
    if (score > 0) scored.push({ icon, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || b.icon.popularity - a.icon.popularity)
    .map(({ icon }) => icon);
}

/**
 * 모든 세트의 찾기 목록(`sets/index.json`): 세트 id → [이름, 한글 검색어 앞 넷, 영어 검색어 앞 여섯, 인기도]. 전체 세트
 * 검색과, 지금 세트에 없을 때 다른 세트에 몇 개 있는지 세는 데 쓴다.
 */
export type SearchIndex = Record<
  string,
  [name: string, ko: string[], tags: string[], popularity: number][]
>;

/** 전체 세트 검색 결과의 한 칸을 가리키는 이름: `세트/아이콘`. */
export const crossKey = (setId: string, name: string) => `${setId}/${name}`;

/** `세트/아이콘`을 나눈다. 세트 없이 아이콘 이름만이면 null. */
export function splitKey(key: string): { setId: string; name: string } | null {
  const at = key.indexOf("/");
  return at < 0 ? null : { setId: key.slice(0, at), name: key.slice(at + 1) };
}

function entriesOf(index: SearchIndex, setId: string): IconEntry[] {
  return index[setId].map(([name, ko, tags, popularity]) => ({
    name: crossKey(setId, name),
    ko,
    tags: [...tags, name.replaceAll("-", " ")],
    category: "",
    popularity,
  }));
}

/**
 * 모든 세트에서 찾는다. 결과의 이름은 `세트/아이콘`이다. 같은 이름의 아이콘이 여러 세트에 있으면 나란히 보여 모양을
 * 견주게 된다. 빈 검색어는 둘러보기 순서(`browseAcross`)다.
 */
export function searchAcross(
  index: SearchIndex | readonly IconEntry[],
  query: string,
): IconEntry[] {
  if (searchTerms(query).length === 0) return browseAcross(index);
  return searchIcons(Array.isArray(index) ? index : crossEntries(index as SearchIndex), query);
}

/**
 * 검색어 없이 전체 세트를 둘러보는 순서: 세트마다 인기 순으로 세우고 한 개씩 돌아가며 섞되, 이미 나온 이름은 뒤로
 * 미룬다. 그러지 않으면 같은 아이콘(검색, 집)이 세트 수만큼 거듭 나온다.
 */
export function browseAcross(index: SearchIndex | readonly IconEntry[]): IconEntry[] {
  const entries = Array.isArray(index) ? index : crossEntries(index as SearchIndex);
  const bySet = new Map<string, IconEntry[]>();
  for (const entry of entries) {
    const setId = entry.name.slice(0, entry.name.indexOf("/"));
    (bySet.get(setId) ?? bySet.set(setId, []).get(setId)!).push(entry);
  }
  const queues = [...bySet.values()].map((list) =>
    [...list].sort((a, b) => b.popularity - a.popularity),
  );
  // 차례마다 세트가 아직 나오지 않은 이름 중 가장 인기 있는 것을 낸다. 이미 나온 이름은 뒤로 미룬다.
  const shown = new Set<string>();
  const nameOf = (entry: IconEntry) => entry.name.slice(entry.name.indexOf("/") + 1);
  const mixed: IconEntry[] = [];
  const later: IconEntry[][] = queues.map(() => []);
  while (queues.some((queue) => queue.length > 0))
    queues.forEach((queue, at) => {
      while (queue.length > 0) {
        const next = queue.shift()!;
        if (shown.has(nameOf(next))) {
          later[at].push(next);
          continue;
        }
        shown.add(nameOf(next));
        mixed.push(next);
        return;
      }
    });
  for (let rank = 0; later.some((list) => rank < list.length); rank += 1)
    for (const list of later) if (rank < list.length) mixed.push(list[rank]);
  return mixed;
}

/** 찾기 목록을 전체 세트 검색의 칸(`세트/아이콘`)들로 편다. 검색어마다 다시 펴지 않게 한 번 만들어 둔다. */
export function crossEntries(index: SearchIndex): IconEntry[] {
  return Object.keys(index).flatMap((setId) => entriesOf(index, setId));
}

/** 검색어에 맞는 아이콘이 있는 세트와 그 수. 많은 순이고 `except` 세트와 0개는 뺀다. */
export function countAcross(
  index: SearchIndex,
  query: string,
  except: string,
): { id: string; count: number }[] {
  if (searchTerms(query).length === 0) return [];
  return Object.keys(index)
    .filter((id) => id !== except)
    .map((id) => ({ id, count: searchIcons(entriesOf(index, id), query).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
}
