// 여러 언어의 검색어를 뜻이 같은 영어로 옮긴다. 사진 제공처 대부분이 영어로만 잘 찾기 때문이다. 옮길 말은 미리 만들어 둔 뜻
// 표에서 찾고 번역 서비스를 부르지 않는다.

/** 붙여 쓴 낱말 → 영어. 찾는 데 도움이 되지 않는 말("사진", "모습")은 빈 글이다. */
export type Meaning = ReadonlyMap<string, string>;

/** 뜻 표에서 "버리는 말"의 영어 자리에 적는 표시. */
const dropped = "-";
/** 한 표현으로 이어 볼 낱말 수. */
const phrase = 5;

/** 띄어쓰기와 전각·반각, 대소문자를 가리지 않게 고른다. */
export const squeeze = (text: string): string =>
  text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

/** 사전 원본 `영어|한국어,…|일본어,…`를 줄마다 나눈다. */
export const rowsOf = (table: string): { english: string; local: string[][] }[] =>
  table
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [english, ...local] = line.split("|");
      return { english, local: local.map((list) => list.split(",").filter((word) => word !== "")) };
    });

/** 표를 만든다. 같은 낱말이 두 번 나오면 앞의 것을 쓴다. */
export function meaningOf(rows: Iterable<readonly [english: string, words: string[]]>): Meaning {
  const meaning = new Map<string, string>();
  for (const [english, words] of rows)
    for (const word of words) {
      const key = squeeze(word);
      if (key && !meaning.has(key)) meaning.set(key, english === dropped ? "" : english);
    }
  return meaning;
}

const latin = /^[\p{Script=Latin}\p{Script=Common}]*$/u;
const hangul = /\p{Script=Hangul}/u;
/** 낱말 뒤에 붙는 조사. 한 글자 낱말("산에서")도 이것을 떼어야 찾는다. */
const particle =
  /(에서의|에서|으로|에게|까지|부터|처럼|보다|이랑|의|을|를|이|가|은|는|와|과|에|로|도|の|を|が|は|に|で|と)$/;
/** 두 글자 넘게 남을 때만 떼는 말: 여럿을 이르는 말과 "하다", "되다"의 꼴. */
const suffix =
  /(들|하는|하고|하며|하기|하다|한|해|된|되는|되다|적인|스러운|중인|중|인|만|した|する|している|な|い)$/;
/** 움직임과 모양을 이르는 말의 꼴. 떼고 "다"를 붙여 으뜸꼴로 찾는다("달리고" → "달리다"). */
const verb = /(고|는|던|며|면서|지만|기|자|네|은|을)$/;

/** 낱말 하나의 뜻. 없으면 undefined, 버리는 말이면 빈 글이다. */
function find(word: string, meaning: Meaning): string | undefined {
  const known = meaning.get(word);
  if (known !== undefined) return known;
  const bare = word.replace(particle, "");
  const root = word.replace(suffix, "");
  const stem = word.replace(verb, "");
  return (
    (bare !== word && bare ? meaning.get(bare) : undefined) ??
    (root !== word && root.length > 1 ? meaning.get(root) : undefined) ??
    (hangul.test(word) && root !== word ? meaning.get(`${root}하다`) : undefined) ??
    (hangul.test(word) && stem !== word && stem ? meaning.get(`${stem}다`) : undefined) ??
    (bare !== word && bare.length > 2 ? find(bare, meaning) : undefined)
  );
}

/** 표에 있는 낱말인지. 조사나 "하다"를 뗀 꼴도 본다. */
export const knows = (word: string, meaning: Meaning): boolean =>
  find(squeeze(word), meaning) !== undefined;

/**
 * 붙여 쓴 말에서 아는 낱말을 앞에서부터 긴 것으로 찾는다. 한글 한 글자는 다른 낱말의 조각이기 쉬워 뺀다. 한글은 절반도
 * 알지 못하면 엉뚱한 조각을 주운 것이라 버린다.
 */
function inside(text: string, meaning: Meaning): string[] {
  const found: string[] = [];
  let covered = 0;
  for (let at = 0; at < text.length;) {
    let size = Math.min(16, text.length - at);
    while (size > 0 && !meaning.has(text.slice(at, at + size))) size--;
    if (size > 1 || (size === 1 && /\p{Script=Han}/u.test(text[at]))) {
      found.push(meaning.get(text.slice(at, at + size))!);
      covered += size;
    }
    at += Math.max(size, 1);
  }
  return hangul.test(text) && covered * 2 < text.length ? [] : found;
}

/** 사람을 이르는 영어. 이것이 있으면 "asian people"의 people은 겹치는 말이다. */
const person =
  /\b(m[ae]n|wom[ae]n|girls?|boys?|child(ren)?|baby|kids?|students?|workers?|employees?|teachers?|doctors?|nurses?|famil(y|ies)|couple|teams?|friends|business(wo)?man|chef|engineer|scientist)\b/;

/**
 * 영어 검색어. 여러 낱말을 이은 표현부터 맞추고 남은 낱말은 따로 맞춰, 쓴 차례대로 잇는다. 로마자로 쓴 말은 그대로 둔다.
 * 아는 말이 하나도 없으면 null이다.
 */
export function toEnglish(q: string, meaning: Meaning): string | null {
  const words = q
    .normalize("NFKC")
    .toLowerCase()
    .split(/[\s,、，]+/)
    .filter(Boolean);
  const found: string[] = [];
  for (let at = 0; at < words.length;) {
    let taken = 0;
    for (let size = Math.min(phrase, words.length - at); size > 0 && !taken; size--) {
      const known = find(words.slice(at, at + size).join(""), meaning);
      if (known === undefined) continue;
      found.push(known);
      taken = size;
    }
    if (!taken) found.push(...(latin.test(words[at]) ? [words[at]] : inside(words[at], meaning)));
    at += Math.max(taken, 1);
  }
  const named = found.some((text) => person.test(text));
  const texts = named ? found.map((text) => text.replace(/(?<=\w) people$/, "")) : found;
  return [...new Set(texts.join(" ").split(" ").filter(Boolean))].join(" ") || null;
}

/** 글자만 보고 알 수 있는 언어. PowerPoint의 언어와 다른 언어로 쳐도 그 언어의 표를 쓰게 한다. */
const scripts: [RegExp, string][] = [
  [hangul, "ko"],
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, "ja"],
  [/\p{Script=Thai}/u, "th"],
  [/\p{Script=Hebrew}/u, "he"],
  [/\p{Script=Greek}/u, "el"],
  [/\p{Script=Devanagari}/u, "hi"],
];

/** 검색어를 읽을 언어. 로마자나 한자처럼 여러 언어가 같이 쓰는 글자면 사용자의 언어다. */
export const readingOf = (q: string, wanted: string): string =>
  scripts.find(([script]) => script.test(q))?.[1] ?? wanted;
