import { rememberCatalog, rememberSamples, rememberShard, shardOf } from "../lib/iconify.util.js";
import type { SearchIndex } from "../lib/search.util.js";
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

let index: Promise<SearchIndex> | null = null;

/** 모든 세트의 찾기 목록(`sets/index.json`)을 받는다. 한 번만 받고, 실패하면 다음에 다시 받는다. */
export function fetchIndex(fetcher: typeof fetch = fetch): Promise<SearchIndex> {
  index ??= (async () => {
    const response = await fetcher("sets/index.json");
    if (!response.ok) throw new Error(`찾기 목록을 받지 못했다 (${response.status})`);
    return (await response.json()) as SearchIndex;
  })().catch((error: unknown) => {
    index = null;
    throw error;
  });
  return index;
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
