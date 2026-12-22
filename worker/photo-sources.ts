// 스톡 사진 제공처. 저마다 다른 답을 무늬의 Photo로 옮긴다. 열쇠는 Worker 비밀 값이고 화면에는 가지 않는다.
import type {
  Photo,
  PhotoKind,
  PhotoOrientation,
  PhotoSource,
} from "../src/lib/entities/photo/model/types.js";
import type { App } from "./api.js";

/** 한 쪽의 사진 수. */
const pageSize = 30;

export type Query = {
  q: string;
  kind: PhotoKind;
  orientation: PhotoOrientation;
  /** 두 글자 언어 코드. */
  lang: string;
  page: number;
};
export type Found = { items: Photo[]; next: number | null };

export interface Source {
  /** 쓸 열쇠. 넣지 않은 제공처면 undefined, 열쇠가 필요 없는 곳이면 빈 글이다. */
  key: (env: App["Bindings"]) => string | undefined;
  /** 스톡 사진이 아닌 자료실. 결과를 스톡 사진 뒤에 둔다. */
  archive?: boolean;
  kinds: readonly PhotoKind[];
  search: (key: string, query: Query) => Promise<Found>;
  /** 넣을 큰 파일의 주소. 없는 사진이면 null. */
  file: (key: string, id: string) => Promise<string | null>;
}

/** 제공처가 거절했거나 답하지 못했다. */
export class SourceError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`photo source ${status}`);
    this.status = status;
  }
}

/** 방향으로 거르지 못하는 제공처의 답을 여기서 거른다. */
const faces = (size: { width: number; height: number }, orientation: PhotoOrientation) =>
  orientation === "any" || (orientation === "landscape") === size.width > size.height;

async function json<T>(url: URL, headers: Record<string, string> = {}): Promise<T> {
  const response = await fetch(url, { headers: { Accept: "application/json", ...headers } });
  if (!response.ok) throw new SourceError(response.status);
  return response.json();
}

// ---- Pixabay: https://pixabay.com/api/docs/ ----

type PixabayHit = {
  id: number;
  pageURL: string;
  tags: string;
  webformatURL: string;
  largeImageURL: string;
  imageWidth: number;
  imageHeight: number;
  user: string;
  user_id: number;
};
type PixabayAnswer = { totalHits: number; hits: PixabayHit[] };

const pixabayLanguages = new Set(
  "cs da de en es fr id it hu nl no pl pt ro sk fi sv tr vi th bg ru el ja ko zh".split(" "),
);

function pixabayUrl(key: string, params: Record<string, string>): URL {
  const url = new URL("https://pixabay.com/api/");
  url.search = new URLSearchParams({ key, ...params }).toString();
  return url;
}

const pixabay: Source = {
  key: (env) => env.PIXABAY_KEY,
  kinds: ["photo", "illustration"],
  async search(key, { q, kind, orientation, lang, page }) {
    const language = lang === "nb" ? "no" : lang;
    const answer = await json<PixabayAnswer>(
      pixabayUrl(key, {
        q,
        lang: pixabayLanguages.has(language) ? language : "en",
        image_type: kind,
        orientation: { any: "all", landscape: "horizontal", portrait: "vertical" }[orientation],
        safesearch: "true",
        page: String(page),
        per_page: String(pageSize),
      }),
    );
    return {
      items: answer.hits.map((hit) => ({
        source: "pixabay",
        id: String(hit.id),
        title: hit.tags,
        author: hit.user,
        authorUrl: `https://pixabay.com/users/${encodeURIComponent(hit.user)}-${hit.user_id}/`,
        pageUrl: hit.pageURL,
        // 주소의 _640을 _340으로 바꾸면 높이 340px 그림이 온다(문서에 있는 방법).
        thumb: hit.webformatURL.replace("_640", "_340"),
        preview: hit.webformatURL,
        width: hit.imageWidth,
        height: hit.imageHeight,
      })),
      next: page * pageSize < answer.totalHits ? page + 1 : null,
    };
  },
  async file(key, id) {
    const answer = await json<PixabayAnswer>(pixabayUrl(key, { id }));
    return answer.hits[0]?.largeImageURL ?? null;
  },
};

// ---- Pexels: https://www.pexels.com/api/documentation/ ----

type PexelsPhoto = {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  alt: string | null;
  src: { medium: string; large: string; large2x: string };
};
type PexelsAnswer = { photos: PexelsPhoto[]; next_page?: string };

const pexelsLocales = new Map(
  (
    "en-US pt-BR es-ES ca-ES de-DE it-IT fr-FR sv-SE id-ID pl-PL ja-JP zh-CN ko-KR th-TH nl-NL " +
    "hu-HU vi-VN cs-CZ da-DK fi-FI uk-UA el-GR ro-RO nb-NO sk-SK tr-TR ru-RU"
  )
    .split(" ")
    .map((locale) => [locale.slice(0, 2), locale]),
);

const pexels: Source = {
  key: (env) => env.PEXELS_KEY,
  kinds: ["photo"],
  async search(key, { q, orientation, lang, page }) {
    // 검색어가 없으면 편집자가 고른 사진이다. 그 목록은 방향으로 거르지 못한다.
    const url = new URL(`https://api.pexels.com/v1/${q ? "search" : "curated"}`);
    url.searchParams.set("page", String(page));
    url.searchParams.set("per_page", String(pageSize));
    if (q) {
      url.searchParams.set("query", q);
      url.searchParams.set("locale", pexelsLocales.get(lang) ?? "en-US");
      if (orientation !== "any") url.searchParams.set("orientation", orientation);
    }
    const answer = await json<PexelsAnswer>(url, { Authorization: key });
    return {
      items: answer.photos
        .filter((photo) => faces(photo, orientation))
        .map((photo) => ({
          source: "pexels",
          id: String(photo.id),
          title: photo.alt ?? "",
          author: photo.photographer,
          authorUrl: photo.photographer_url,
          pageUrl: photo.url,
          thumb: photo.src.medium,
          preview: photo.src.large,
          width: photo.width,
          height: photo.height,
        })),
      next: answer.next_page ? page + 1 : null,
    };
  },
  async file(key, id) {
    try {
      const url = new URL(`https://api.pexels.com/v1/photos/${id}`);
      return (await json<PexelsPhoto>(url, { Authorization: key })).src.large2x;
    } catch (error) {
      if (error instanceof SourceError && error.status === 404) return null;
      throw error;
    }
  },
};

// ---- Openverse: https://api.openverse.org/v1/ ----
// StockSnap, Flickr, rawpixel 같은 곳의 공개 그림을 모은 색인이다. 저작자를 적지 않아도 되는 것(CC0, 퍼블릭 도메인)만 찾는다.

type OpenverseImage = {
  id: string;
  title: string | null;
  url: string;
  thumbnail: string;
  foreign_landing_url: string;
  creator: string | null;
  creator_url: string | null;
  width: number | null;
  height: number | null;
};
type OpenverseAnswer = { page: number; page_count: number; results: OpenverseImage[] };

const openverseUrl = "https://api.openverse.org/v1/";
let openverseToken: { value: string; until: number } | undefined;

/** 열쇠(`<client id>:<secret>`)를 잠깐 쓰는 토큰으로 바꾼다. 살아 있는 동안 다시 쓴다. */
async function openverseHeaders(key: string): Promise<Record<string, string>> {
  if (!openverseToken || openverseToken.until < Date.now()) {
    const [id, secret] = key.split(":");
    const response = await fetch(`${openverseUrl}auth_tokens/token/`, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: id,
        client_secret: secret,
      }),
    });
    if (!response.ok) throw new SourceError(response.status);
    const token: { access_token: string; expires_in: number } = await response.json();
    openverseToken = {
      value: token.access_token,
      until: Date.now() + (token.expires_in - 60) * 1000,
    };
  }
  return { Authorization: `Bearer ${openverseToken.value}` };
}

const openverse: Source = {
  key: (env) => env.OPENVERSE_KEY,
  kinds: ["photo", "illustration"],
  async search(key, { q, kind, orientation, page }) {
    // 검색어 없이 고른 사진을 주는 길이 없다.
    if (!q) return { items: [], next: null };
    const url = new URL("images/", openverseUrl);
    url.search = new URLSearchParams({
      q,
      license: "cc0,pdm",
      category: kind === "photo" ? "photograph" : "illustration",
      page: String(page),
      page_size: String(pageSize),
      ...(orientation !== "any" && {
        aspect_ratio: { landscape: "wide", portrait: "tall" }[orientation],
      }),
    }).toString();
    const answer = await json<OpenverseAnswer>(url, await openverseHeaders(key));
    return {
      items: answer.results.map((image) => ({
        source: "openverse",
        id: image.id,
        title: image.title ?? "",
        author: image.creator ?? "Openverse",
        authorUrl: image.creator_url ?? image.foreign_landing_url,
        pageUrl: image.foreign_landing_url,
        thumb: image.thumbnail,
        preview: image.url,
        width: image.width ?? 1600,
        height: image.height ?? 1067,
      })),
      next: page < answer.page_count ? page + 1 : null,
    };
  },
  async file(key, id) {
    try {
      const url = new URL(`images/${id}/`, openverseUrl);
      return (await json<OpenverseImage>(url, await openverseHeaders(key))).url;
    } catch (error) {
      if (error instanceof SourceError && error.status === 404) return null;
      throw error;
    }
  },
};

// ---- Wikimedia Commons: https://commons.wikimedia.org/w/api.php ----
// 저작권 제한이 없는 것(CC0, 퍼블릭 도메인)만 찾는다. 슬라이드에 저작자를 적지 않아도 되는 것만 두려는 것이다.

type CommonsImage = {
  thumburl: string;
  descriptionurl: string;
  width: number;
  height: number;
  extmetadata?: Partial<Record<"Artist" | "LicenseShortName", { value: string }>>;
};
type CommonsPage = { pageid: number; index?: number; title: string; imageinfo?: [CommonsImage] };
type CommonsAnswer = {
  error?: { code: string };
  continue?: object;
  query?: { pages: CommonsPage[] };
};

async function commons(params: Record<string, string>): Promise<CommonsAnswer> {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiextmetadatafilter: "Artist|LicenseShortName",
    ...params,
  }).toString();
  const ask = () => json<CommonsAnswer>(url, { "User-Agent": "stock-photo-search/1.0" });
  let answer = await ask();
  // 검색이 붐비면 200에 오류를 담아 준다. 자주 그래서 한 번만 쉬었다가 다시 묻는다.
  if (answer.error) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    answer = await ask();
  }
  if (answer.error) throw new SourceError(503);
  return answer;
}

const wikimedia: Source = {
  key: () => "",
  archive: true,
  kinds: ["photo", "illustration"],
  async search(_key, { q, kind, orientation, page }) {
    // 검색 문법으로 읽히는 글자를 뺀다.
    const words = q.replace(/[":|~*?\\/<>()[\]{}!-]+/g, " ").trim();
    if (!words && kind === "illustration") return { items: [], next: null };
    const answer = await commons({
      generator: "search",
      gsrnamespace: "6",
      gsrlimit: String(pageSize),
      gsroffset: String((page - 1) * pageSize),
      gsrsearch: [
        "haslicense:unrestricted",
        kind === "photo" ? "filetype:bitmap filew:>1200" : "filetype:drawing",
        words || 'incategory:"Featured pictures on Wikimedia Commons"',
      ].join(" "),
      iiurlwidth: "330",
    });
    return {
      items: (answer.query?.pages ?? [])
        .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
        .flatMap(({ pageid, title, imageinfo }) => {
          const image = imageinfo?.[0];
          if (!image?.thumburl || !faces(image, orientation)) return [];
          if (!/^(cc0|public domain)/i.test(image.extmetadata?.LicenseShortName?.value ?? ""))
            return [];
          const author = image.extmetadata?.Artist?.value.replace(/<[^>]*>/g, "").trim();
          return {
            source: "wikimedia" as const,
            id: String(pageid),
            title: title.replace(/^File:|\.\w+$/g, ""),
            author: author || "Wikimedia Commons",
            authorUrl: image.descriptionurl,
            pageUrl: image.descriptionurl,
            thumb: image.thumburl,
            preview: image.thumburl.replace("/330px-", "/960px-"),
            width: image.width,
            height: image.height,
          };
        }),
      next: answer.continue ? page + 1 : null,
    };
  },
  async file(_key, id) {
    const answer = await commons({ pageids: id, iiurlwidth: "1920" });
    return answer.query?.pages[0]?.imageinfo?.[0].thumburl ?? null;
  },
};

export const sources: Record<PhotoSource, Source> = {
  pixabay,
  pexels,
  openverse,
  wikimedia,
};
