// 스톡 사진 제공처. 저마다 다른 답을 무늬의 Photo로 옮긴다. 열쇠는 Worker 비밀 값이고 화면에는 가지 않는다. 열쇠 없이
// 쓰는 자료실은 photo-archives.ts에 있다.
import type { PhotoSource } from "../src/lib/entities/photo/model/types.js";
import {
  ambientcg,
  cleveland,
  inaturalist,
  nasa,
  phylopic,
  polyhaven,
  wellcome,
} from "./photo-archives.js";
import { asksOrigin } from "./photo-words.js";
import {
  faces,
  json,
  jsonOrNull,
  nothing,
  pageSize,
  SourceError,
  withParams,
  type Source,
} from "./photo-source.js";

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

const pixabayUrl = (key: string, params: Record<string, string>) =>
  withParams("https://pixabay.com/api/", { key, ...params });

/** 한 번에 200장까지 준다. 요청 수는 그대로라 다른 곳보다 많이 받는다. */
const pixabaySize = 90;

const pixabay: Source = {
  key: (env) => env.PIXABAY_KEY,
  // "동양인 회의"를 물으면 회의만 맞는 서양인 사진이 많다.
  archive: (_photo, { q }) => asksOrigin(q),
  kinds: ["photo", "illustration"],
  async search(key, { q, english, kind, orientation, lang, page }) {
    const inEnglish = english !== null && asksOrigin(q);
    const language = inEnglish ? "en" : lang === "nb" ? "no" : lang;
    const answer = await json<PixabayAnswer>(
      pixabayUrl(key, {
        q: inEnglish ? english : q,
        lang: pixabayLanguages.has(language) ? language : "en",
        image_type: kind,
        orientation: { any: "all", landscape: "horizontal", portrait: "vertical" }[orientation],
        safesearch: "true",
        page: String(page),
        per_page: String(pixabaySize),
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
      next: page * pixabaySize < answer.totalHits ? page + 1 : null,
    };
  },
  async file(key, id) {
    const answer = await json<PixabayAnswer>(pixabayUrl(key, { id }));
    return answer.hits[0]?.largeImageURL ?? null;
  },
};

// ---- Unsplash: https://unsplash.com/documentation ----
// 그림 주소를 그대로 쓰고(무늬 서버에 두지 않는다), 넣을 때마다 알리고, 작가와 Unsplash를 링크로 밝히라고 한다.

type UnsplashPhoto = {
  id: string;
  width: number;
  height: number;
  description: string | null;
  alt_description: string | null;
  urls: { regular: string; small: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
};

const unsplashUrl = "https://api.unsplash.com/";
const unsplashHeaders = (key: string) => ({
  Authorization: `Client-ID ${key}`,
  "Accept-Version": "v1",
});
const referral = (address: string) =>
  withParams(address, { utm_source: "munui", utm_medium: "referral" }).href;

const unsplash: Source = {
  key: (env) => env.UNSPLASH_KEY,
  kinds: ["photo"],
  direct: true,
  async search(key, { q, english, orientation, page }) {
    const url = withParams(`${unsplashUrl}${q ? "search/photos" : "photos"}`, {
      page,
      per_page: pageSize,
      ...(q && { query: english ?? q, content_filter: "high" }),
      ...(q && orientation !== "any" && { orientation }),
    });
    const answer = await json<UnsplashPhoto[] | { total_pages: number; results: UnsplashPhoto[] }>(
      url,
      unsplashHeaders(key),
    );
    const photos = Array.isArray(answer) ? answer : answer.results;
    const more = Array.isArray(answer) ? photos.length === pageSize : page < answer.total_pages;
    return {
      items: photos
        .filter((photo) => faces(photo, orientation))
        .map((photo) => ({
          source: "unsplash",
          id: photo.id,
          title: photo.alt_description ?? photo.description ?? "",
          author: photo.user.name,
          authorUrl: referral(photo.user.links.html),
          pageUrl: referral(photo.links.html),
          thumb: photo.urls.small,
          preview: photo.urls.small,
          width: photo.width,
          height: photo.height,
        })),
      next: more ? page + 1 : null,
    };
  },
  async file(key, id) {
    const headers = unsplashHeaders(key);
    const photo = await jsonOrNull<UnsplashPhoto>(new URL(`${unsplashUrl}photos/${id}`), headers);
    if (!photo) return null;
    // 받은 횟수를 세는 곳에 알린다. 알리지 못해도 사진은 준다.
    await json(new URL(photo.links.download_location), headers).catch(console.error);
    return photo.urls.regular;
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
    const url = new URL(`https://api.pexels.com/v1/photos/${id}`);
    return (await jsonOrNull<PexelsPhoto>(url, { Authorization: key }))?.src.large2x ?? null;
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
/** 토큰 발급이 막힌 때까지. 발급은 주소마다 하루 1,000번인데 Worker가 나가는 주소는 남들과 같이 써서 다 차 있을 수 있다. */
let openverseClosed = 0;

/** 열쇠(`<client id>:<secret>`)를 잠깐 쓰는 토큰으로 바꾼다. 살아 있는 동안 다시 쓴다. */
async function openverseHeaders(key: string): Promise<Record<string, string>> {
  if (!openverseToken || openverseToken.until < Date.now()) {
    if (Date.now() < openverseClosed) throw new SourceError(429, "openverse token");
    const [id, secret] = key.split(":");
    const response = await fetch(`${openverseUrl}auth_tokens/token/`, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: id,
        client_secret: secret,
      }),
    });
    if (response.status === 429)
      openverseClosed = Date.now() + (Number(response.headers.get("Retry-After")) || 60) * 1000;
    if (!response.ok) throw new SourceError(response.status, "openverse token");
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
  async search(key, { q, english, kind, orientation, page }) {
    // 검색어 없이 고른 사진을 주는 길이 없다.
    if (!q) return nothing;
    const url = withParams(`${openverseUrl}images/`, {
      q: english ?? q,
      license: "cc0,pdm",
      category: kind === "photo" ? "photograph" : "illustration",
      page,
      page_size: pageSize,
      ...(orientation !== "any" && {
        aspect_ratio: { landscape: "wide", portrait: "tall" }[orientation],
      }),
    });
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
    const url = new URL(`images/${id}/`, openverseUrl);
    return (await jsonOrNull<OpenverseImage>(url, await openverseHeaders(key)))?.url ?? null;
  },
};

// ---- 한국관광공사 포토코리아: https://www.data.go.kr/data/15101914/openapi.do ----
// 한국의 풍경, 음식, 축제 사진. 공공누리 1유형이라 쓸 때 출처를 적어야 해서, 넣거나 복사할 때 사진 안에 적는다(credit).

type KoreaPhoto = {
  galTitle: string;
  galWebImageUrl: string;
  galPhotographer: string;
  galPhotographyLocation: string;
};
type KoreaAnswer = {
  response: {
    header: { resultCode: string };
    /** 찾은 것이 없으면 items가 빈 글이다. */
    body: { items: "" | { item: KoreaPhoto[] }; totalCount: number };
  };
};

const koreaFiles = "https://tong.visitkorea.or.kr/cms2/website/";

const visitkorea: Source = {
  key: (env) => env.VISITKOREA_KEY,
  // 꼬리표만 맞는 풍경이 많다("커피"에 전망대). 제목이나 찍은 곳에 찾는 말이 있는 것만 스톡 사진과 섞는다.
  archive: ({ title }, { korean }) =>
    !title.replaceAll(" ", "").includes((korean ?? "").replaceAll(" ", "")),
  kinds: ["photo"],
  async search(key, { korean, orientation, page }) {
    // 사진의 크기를 알려 주지 않아 방향을 고르면 뺀다.
    if (korean === null || orientation !== "any") return nothing;
    const { response } = await json<KoreaAnswer>(
      withParams(
        `https://apis.data.go.kr/B551011/PhotoGalleryService1/${korean ? "gallerySearchList1" : "galleryList1"}`,
        {
          // 포털이 주는 열쇠는 이미 주소용으로 바꾼 글이다.
          serviceKey: decodeURIComponent(key),
          MobileOS: "ETC",
          MobileApp: "munui",
          _type: "json",
          // 제목 순과 수정한 순.
          arrange: korean ? "A" : "C",
          numOfRows: pageSize,
          pageNo: page,
          ...(korean && { keyword: korean }),
        },
      ),
    );
    if (response.header.resultCode !== "0000") throw new SourceError(502, "visitkorea");
    const { items, totalCount } = response.body;
    return {
      items: (items ? items.item : []).flatMap((photo) => {
        // 주소는 `…/<번호 끝 두 자리>/<번호>.<확장자>`다.
        const id = photo.galWebImageUrl.match(/\/\d\d\/(\d+\.jpe?g|\d+\.png)$/i)?.[1];
        if (!id) return [];
        const file = koreaFile(id)!;
        const author = photo.galPhotographer.replace(/^한국관광공사\s*/, "") || "한국관광공사";
        const pageUrl = `https://phoko.visitkorea.or.kr/`;
        return {
          source: "visitkorea" as const,
          id,
          title: [photo.galTitle, photo.galPhotographyLocation].filter(Boolean).join(", "),
          author,
          authorUrl: pageUrl,
          pageUrl,
          thumb: koreaThumb(id),
          preview: file,
          width: 0,
          height: 0,
          credit: `ⓒ한국관광공사 포토코리아-${author}`,
        };
      }),
      next: page * pageSize < totalCount ? page + 1 : null,
    };
  },
  file: async (_key, id) => koreaFile(id),
};

/** 너비 300px. 원본은 한 장에 600KB라 격자에 쓰기에 무겁고, 중간 크기(`_image2_1`)에는 워터마크가 있다. */
function koreaThumb(id: string): string {
  const [number, type] = id.split(".");
  return `https://tong.visitkorea.or.kr/cms/resource_photo/${number.slice(-2)}/${number}_image3_1.${type}`;
}

function koreaFile(id: string): string | null {
  const folder = id.match(/(\d\d)\.\w+$/)?.[1];
  return folder ? `${koreaFiles}${folder}/${id}` : null;
}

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
  const url = withParams("https://commons.wikimedia.org/w/api.php", {
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiextmetadatafilter: "Artist|LicenseShortName",
    ...params,
  });
  const ask = () => json<CommonsAnswer>(url);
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
  async search(_key, { q, english, kind, orientation, page }) {
    // 검색 문법으로 읽히는 글자를 뺀다.
    const words = (english ?? q).replace(/[":|~*?\\/<>()[\]{}!-]+/g, " ").trim();
    if (!words && kind === "illustration") return nothing;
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
  unsplash,
  pixabay,
  pexels,
  openverse,
  visitkorea,
  inaturalist,
  polyhaven,
  ambientcg,
  nasa,
  cleveland,
  wellcome,
  phylopic,
  wikimedia,
};
