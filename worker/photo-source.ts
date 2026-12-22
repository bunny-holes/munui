// 스톡 사진 제공처가 갖출 모양과, 제공처들이 같이 쓰는 것.
import type { Photo, PhotoKind, PhotoOrientation } from "../src/lib/entities/photo/model/types.js";
import type { App } from "./api.js";

/** 한 쪽의 사진 수. */
export const pageSize = 30;
/** 이보다 오래 답하지 않는 제공처는 이번 결과에서 뺀다. 하나가 느려 모두가 기다리지 않게 한다. */
const patience = 6000;
/** 우리를 알리는 이름. 어느 서비스인지는 밝히지 않는다. */
export const userAgent = "stock-photo-search/1.0";

export type Query = {
  q: string;
  /** 영어로 옮긴 검색어. 영어로만 찾는 제공처가 쓴다. 옮기지 못했으면 null. */
  english: string | null;
  /** 한국어로 옮긴 검색어. 한국어로만 찾는 제공처가 쓴다. 옮기지 못했으면 null. */
  korean: string | null;
  kind: PhotoKind;
  orientation: PhotoOrientation;
  /** 두 글자 언어 코드. */
  lang: string;
  page: number;
};
export type Found = { items: Photo[]; next: number | null };
export const nothing: Found = { items: [], next: null };

export interface Source {
  /** 쓸 열쇠. 넣지 않은 제공처면 undefined, 열쇠가 필요 없는 곳이면 빈 글이다. */
  key: (env: App["Bindings"]) => string | undefined;
  /** 스톡 사진이 아닌 자료실. 결과를 스톡 사진 뒤에 둔다. 사진마다 다르면 함수로 가린다. */
  archive?: boolean | ((photo: Photo, query: Query) => boolean);
  /** 큰 파일을 무늬 서버로 옮기지 않고 제공처에서 바로 받게 하는 곳. */
  direct?: boolean;
  kinds: readonly PhotoKind[];
  search: (key: string, query: Query) => Promise<Found>;
  /** 넣을 큰 파일의 주소. 없는 사진이면 null. */
  file: (key: string, id: string) => Promise<string | null>;
}

/** 제공처가 거절했거나 답하지 못했다. */
export class SourceError extends Error {
  readonly status: number;
  constructor(status: number, host = "") {
    super(`photo source ${host} ${status}`);
    this.status = status;
  }
}

/** 방향으로 거르지 못하는 제공처의 답을 여기서 거른다. */
export const faces = (
  size: { width: number; height: number },
  orientation: PhotoOrientation,
): boolean => orientation === "any" || (orientation === "landscape") === size.width > size.height;

/** 주소에 검색 조건을 붙인다. */
export function withParams(address: string, params: Record<string, string | number>): URL {
  const url = new URL(address);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  return url;
}

export async function json<T>(url: URL, headers: Record<string, string> = {}): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": userAgent, ...headers },
    signal: AbortSignal.timeout(patience),
  }).catch(() => {
    throw new SourceError(504, url.hostname);
  });
  if (!response.ok) throw new SourceError(response.status, url.hostname);
  return response.json<T>().catch(() => {
    throw new SourceError(502, url.hostname);
  });
}

/** 없는 사진(404)이면 null. */
export async function jsonOrNull<T>(url: URL, headers?: Record<string, string>): Promise<T | null> {
  try {
    return await json<T>(url, headers);
  } catch (error) {
    if (error instanceof SourceError && error.status === 404) return null;
    throw error;
  }
}
