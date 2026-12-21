import { rememberCatalog, rememberSamples, rememberShard, shardOf } from "../lib/iconify.util.js";
import {
  joinIndex,
  type BaseIndex,
  type SearchIndex,
  type TermsIndex,
} from "../lib/search.util.js";
import type { IconCatalog, SetSamples } from "../model/types.js";

const catalogs = new Map<string, Promise<IconCatalog>>();
const svgs = new Map<string, Promise<string>>();

function remember<T>(
  cache: Map<string, Promise<T>>,
  key: string,
  load: () => Promise<T>,
): Promise<T> {
  const hit = cache.get(key);
  if (hit) return hit;
  const pending = load().catch((error: unknown) => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, pending);
  return pending;
}

/** 세트 목록의 주소. 작업창과 같은 곳에 `sets/<세트>.json`으로 둔다. */
export function catalogUrl(setId: string): string {
  return `sets/${encodeURIComponent(setId)}.json`;
}

/** 세트 목록을 받는다. 같은 주소는 한 번만 받는다. */
export function fetchCatalog(url: string, fetcher: typeof fetch = fetch): Promise<IconCatalog> {
  return remember(catalogs, url, async () => {
    const response = await fetcher(url);
    if (!response.ok) throw new Error(`아이콘 목록을 받지 못했다: ${url} (${response.status})`);
    const catalog = (await response.json()) as IconCatalog;
    rememberCatalog(catalog);
    return catalog;
  });
}

/** 한 언어의 검색어 파일 주소. 세트 목록 옆 `sets/terms/<언어>/<세트>.json`이다. */
export function termsUrl(language: string, setId: string): string {
  return `sets/terms/${encodeURIComponent(language)}/${encodeURIComponent(setId)}.json`;
}

const terms = new Map<string, Promise<Record<string, string[]>>>();

/**
 * 한 언어의 검색어(아이콘 이름 → 검색어)를 받는다. 영어는 목록의 태그가 검색어라 받지 않는다. 그 언어나 세트의
 * 검색어를 아직 만들지 않았으면(404) 빈 것이다.
 */
export function fetchTerms(
  language: string,
  setId: string,
  fetcher: typeof fetch = fetch,
): Promise<Record<string, string[]>> {
  if (language === "en") return Promise.resolve({});
  const url = termsUrl(language, setId);
  return remember(terms, url, async () => {
    const response = await fetcher(url);
    if (response.status === 404) return {};
    if (!response.ok) throw new Error(`검색어를 받지 못했다: ${url} (${response.status})`);
    return (await response.json()) as Record<string, string[]>;
  });
}

const localCatalogs = new Map<string, Promise<IconCatalog>>();

/**
 * 세트 목록에 사용자 언어의 검색어를 끼워 받는다. 목록은 언어마다 다시 받지 않는다. 검색어를 받지 못하면 영어로만
 * 찾는 목록이다(다음에 다시 받는다).
 */
export function fetchLocalCatalog(
  setId: string,
  language: string,
  fetcher: typeof fetch = fetch,
): Promise<IconCatalog> {
  return remember(localCatalogs, `${language}/${setId}`, async () => {
    const [catalog, local] = await Promise.all([
      fetchCatalog(catalogUrl(setId), fetcher),
      fetchTerms(language, setId, fetcher).catch(() => {
        localCatalogs.delete(`${language}/${setId}`);
        return {} as Record<string, string[]>;
      }),
    ]);
    return {
      ...catalog,
      icons: catalog.icons.map((icon) =>
        Object.hasOwn(local, icon.name) ? { ...icon, terms: local[icon.name] } : icon,
      ),
    };
  });
}

const shards = new Map<string, Promise<void>>();

/**
 * 전체 세트 검색 결과를 그릴 그림 조각을 받는다. 그림을 목록에 싣지 않는 세트(Material Symbols)와 이미 받은 조각은
 * 건너뛴다. 새로 받은 조각 수를 돌려준다(0이면 다시 그릴 것이 없다). 받지 못한 조각은 다음에 다시 받는다.
 */
export async function fetchDrawings(
  keys: readonly { setId: string; name: string }[],
  withBodies: (setId: string) => boolean,
  fetcher: typeof fetch = fetch,
): Promise<number> {
  const wanted = new Set(
    keys
      .filter(({ setId }) => withBodies(setId))
      .map(({ setId, name }) => `${setId}/${shardOf(name)}`),
  );
  const fresh = [...wanted].filter((path) => !shards.has(path));
  await Promise.all(
    [...wanted].map((path) =>
      remember(shards, path, async () => {
        const response = await fetcher(`sets/shards/${path}.json`);
        if (!response.ok) throw new Error(`그림 조각을 받지 못했다: ${path} (${response.status})`);
        rememberShard(path.slice(0, path.lastIndexOf("/")), await response.json());
      }),
    ),
  );
  return fresh.length;
}

const indexes = new Map<string, Promise<SearchIndex>>();
const baseIndex = new Map<string, Promise<BaseIndex>>();

/**
 * 모든 세트의 찾기 목록을 받는다: 언어와 상관없는 `sets/index.json`에 사용자 언어의 `sets/terms/<언어>/index.json`을
 * 끼운다. 언어마다 한 번만 받고, 실패하면 다음에 다시 받는다. 그 언어의 검색어가 없으면 영어로만 찾는다.
 */
export function fetchIndex(language = "en", fetcher: typeof fetch = fetch): Promise<SearchIndex> {
  return remember(indexes, language, async () => {
    const [base, local] = await Promise.all([
      remember(baseIndex, "", async () => {
        const response = await fetcher("sets/index.json");
        if (!response.ok) throw new Error(`찾기 목록을 받지 못했다 (${response.status})`);
        return (await response.json()) as BaseIndex;
      }),
      language === "en"
        ? ({} as TermsIndex)
        : fetcher(termsUrl(language, "index")).then(async (response) => {
            if (response.status === 404) return {} as TermsIndex;
            if (!response.ok) throw new Error(`검색어 목록을 받지 못했다 (${response.status})`);
            return (await response.json()) as TermsIndex;
          }),
    ]);
    return joinIndex(base, local);
  });
}

let samples: Promise<Record<string, SetSamples>> | null = null;

/** 세트 고르기의 견본(`sets/samples.json`)을 받는다. 한 번만 받고, 실패하면 다음에 다시 받는다. */
export function fetchSamples(fetcher: typeof fetch = fetch): Promise<Record<string, SetSamples>> {
  samples ??= (async () => {
    const response = await fetcher("sets/samples.json");
    if (!response.ok) throw new Error(`세트 견본을 받지 못했다 (${response.status})`);
    const all = (await response.json()) as Record<string, SetSamples>;
    for (const [setId, entry] of Object.entries(all)) rememberSamples(setId, entry);
    return all;
  })().catch((error: unknown) => {
    samples = null;
    throw error;
  });
  return samples;
}

/** 세트가 준 주소에서 SVG를 받는다. 같은 주소는 한 번만 받는다. */
export function fetchSvg(url: string, fetcher: typeof fetch = fetch): Promise<string> {
  return remember(svgs, url, async () => {
    const response = await fetcher(url);
    if (!response.ok) throw new Error(`SVG를 받지 못했다: ${url} (${response.status})`);
    return response.text();
  });
}
