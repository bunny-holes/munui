import { meaningOf, readingOf, toEnglish, type Meaning } from "../lib/meaning.util.js";

/** 뜻 표를 만들어 둔 언어. 표는 `vp run sets`가 scripts/sources/meaning/에서 만든다. */
const ready: ReadonlySet<string> = new Set(["ko", "ja"]);

const tables = new Map<string, Promise<Meaning>>();

/** 한 언어의 뜻 표 `sets/meaning/<언어>.json`(영어 → 그 언어의 낱말들)을 받는다. 언어마다 한 번만 받고, 실패하면 다음에 다시 받는다. */
function fetchMeaning(language: string, fetcher: typeof fetch): Promise<Meaning> {
  const hit = tables.get(language);
  if (hit) return hit;
  const pending = (async () => {
    const response = await fetcher(`sets/meaning/${language}.json`);
    if (!response.ok) throw new Error(`뜻 표를 받지 못했다: ${language} (${response.status})`);
    return meaningOf(Object.entries((await response.json()) as Record<string, string[]>));
  })();
  tables.set(language, pending);
  pending.catch(() => tables.delete(language));
  return pending;
}

/** 검색어를 영어로 옮긴다. 표가 없는 언어거나 옮기지 못하면 null이다. 표를 받지 못해도 찾기는 이어지게 한다. */
export async function englishOf(
  q: string,
  wanted: string,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  const language = readingOf(q, wanted);
  if (!q || !ready.has(language)) return null;
  return fetchMeaning(language, fetcher).then(
    (meaning) => toEnglish(q, meaning),
    () => null,
  );
}
