import type { IconEntry } from "../model/types.js";

/**
 * 견주기 좋게 글을 고른다. 전각·반각을 맞추고(ＡＢ → ab, ｶﾅ → カナ), 소문자로 바꾸고, 라틴·그리스·키릴 글자의 악센트(é →
 * e)와 아랍어·히브리어의 모음 부호를 뗀다. 일본어 가타카나는 히라가나로 모아 어느 쪽으로 쳐도 맞게 한다. 한글, 일본어
 * 탁음(が), 태국어·인도 글자의 모음 부호는 뜻이 바뀌므로 그대로 둔다. 검색어와 목록의 검색어 모두 이것을 거친다.
 */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0591-\u05c7\u0610-\u061a\u064b-\u065f\u0670\u0640]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) - 0x60));
}

/** 검색어를 낱말로 나눈다. 밑줄과 하이픈은 띄어쓰기로 본다. */
export function searchTerms(query: string): string[] {
  return normalizeText(query)
    .split(/[\s_-]+/)
    .filter((term) => term !== "");
}

/** 낱말 사이를 띄우지 않는 글자(한자, 가나, 태국·라오·크메르·미얀마 글자). 이런 말은 낱말 안 어디든 맞춘다. */
const unspaced =
  /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u;
/** 한 글자로도 뜻이 되는 한자. 검색어 안에 든 한 글자 낱말("赤い家"의 家)도 맞춘다. */
const ideograph = /^\p{sc=Han}+$/u;
/** 영어 이름과 태그에 맞춰 볼 낱말: 라틴 기본 글자와 숫자만. */
const ascii = /^[\x20-\x7e]+$/;

/**
 * 사용자 언어의 낱말이 그 언어의 검색어(`terms`)에 맞는 정도. 같으면 가장 높고, 앞이 같으면("저" → 저장) 그다음,
 * 검색어 안에 들면("저장하기"의 저장, "빨간집"의 집) 그다음이다. 띄어 쓰는 말은 한 글자 검색어가 낱말 안에 들기만 해서는
 * 너무 많이 걸려 앞이 같을 때까지만 본다. 띄어 쓰지 않는 말(일본어, 중국어, 태국어)은 낱말 안 어디든 맞춘다.
 */
function localScore(icon: IconEntry, term: string): number {
  const terms = icon.terms;
  if (!terms) return 0;
  if (terms[0] === term) return 90;
  if (terms.includes(term)) return 70;
  if (terms.some((word) => word.split(" ").includes(term))) return 50;
  if (terms.some((word) => word.startsWith(term))) return 35;
  const inside = term.length >= 2 || unspaced.test(term);
  if (inside && terms.some((word) => word.includes(term))) return 20;
  if (
    terms.some(
      (word) => (word.length >= 2 || ideograph.test(word)) && word !== "" && term.includes(word),
    )
  )
    return 15;
  return 0;
}

/**
 * 낱말 하나가 아이콘에 맞는 정도. 라틴 기본 글자 낱말은 이름과 영어 검색어에 먼저 맞추고, 맞지 않으면 사용자 언어의
 * 검색어(프랑스어 maison 같은 것)에 맞춘다. 다른 글자의 낱말은 사용자 언어의 검색어에만 맞춘다.
 */
function termScore(icon: IconEntry, term: string): number {
  if (!ascii.test(term)) return localScore(icon, term);
  return englishScore(icon, term) || localScore(icon, term);
}

function englishScore(icon: IconEntry, term: string): number {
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
 * 사용자 언어의 낱말은 그 언어의 검색어(`terms`)에, 영어 낱말은 이름과 영어 검색어에 맞춘다. 섞어 쳐도 된다.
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
 * 모든 세트의 찾기 목록: 세트 id → [이름, 사용자 언어 검색어 앞 넷, 영어 검색어 앞 여섯, 인기도]. 전체 세트 검색과,
 * 지금 세트에 없을 때 다른 세트에 몇 개 있는지 세는 데 쓴다. `sets/index.json`(언어와 상관없는 것)과
 * `sets/terms/<언어>/index.json`(그 언어의 검색어)을 받아 합친 것이다(`fetchIndex`).
 */
export type SearchIndex = Record<
  string,
  [name: string, terms: string[], tags: string[], popularity: number][]
>;

/** `sets/index.json`: 세트 id → [이름, 영어 검색어 앞 여섯, 인기도]. */
export type BaseIndex = Record<string, [name: string, tags: string[], popularity: number][]>;

/** `sets/terms/<언어>/index.json`: 세트 id → 목록과 같은 차례의 검색어 앞 넷. 검색어가 없는 아이콘은 빈 배열이다. */
export type TermsIndex = Record<string, string[][]>;

/** 언어와 상관없는 찾기 목록에 한 언어의 검색어를 끼운다. 검색어가 없는 세트나 아이콘은 빈 배열이다. */
export function joinIndex(base: BaseIndex, terms: TermsIndex = {}): SearchIndex {
  return Object.fromEntries(
    Object.entries(base).map(([setId, rows]) => [
      setId,
      rows.map(([name, tags, popularity], at) => [
        name,
        terms[setId]?.[at] ?? [],
        tags,
        popularity,
      ]),
    ]),
  );
}

/** 전체 세트 검색 결과의 한 칸을 가리키는 이름: `세트/아이콘`. */
export const crossKey = (setId: string, name: string) => `${setId}/${name}`;

/** `세트/아이콘`을 나눈다. 세트 없이 아이콘 이름만이면 null. */
export function splitKey(key: string): { setId: string; name: string } | null {
  const at = key.indexOf("/");
  return at < 0 ? null : { setId: key.slice(0, at), name: key.slice(at + 1) };
}

function entriesOf(index: SearchIndex, setId: string): IconEntry[] {
  return index[setId].map(([name, terms, tags, popularity]) => ({
    name: crossKey(setId, name),
    terms,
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
