// 열쇠 없이 쓰는 자료실: 자연 사진, 배경 질감, 우주, 명화, 옛 도감, 실루엣. 저작자를 적지 않아도 되는 것(CC0, 퍼블릭
// 도메인)만 찾는다. iNaturalist 말고는 영어로만 찾으므로, 영어로 옮기지 못한 검색어는 묻지 않는다.
import { isPhotoId } from "../src/lib/entities/photo/lib/photo.util.js";
import polyhavenList from "./polyhaven.json" with { type: "json" };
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

const open = { key: () => "", archive: true } as const;

/** 질감만 모은 곳에서 찾을 말. 모두가 질감이고 배경이라 그 말은 거르는 데 쓰지 않는다. */
const materialWords = (english: string | null) =>
  (english ?? "").replace(/\b(background|texture|pattern)s?\b/g, "").trim();

// ---- iNaturalist: https://api.inaturalist.org/v2/docs/ ----
// 동식물 사진. 검색어와 이름이 똑같은 생물만 찾는다. 비슷한 이름까지 받으면 "ship"에 바퀴벌레가 나온다.

type Taxon = {
  id: number;
  name: string;
  matched_term?: string;
  preferred_common_name?: string;
  observations_count: number;
};
type Observation = {
  uri: string;
  photos: {
    id: number;
    url: string;
    license_code: string | null;
    original_dimensions: { width: number; height: number } | null;
  }[];
  user: { login: string; name: string | null };
  taxon: Pick<Taxon, "name" | "preferred_common_name"> | null;
};

/** 주소마다 1분에 100번까지 받는데, Worker가 나가는 주소는 남들과 같이 써서 가끔 막힌다(429). 한 번만 쉬었다 다시 묻는다. */
async function nature<T>(address: string, params: Record<string, string | number>): Promise<T> {
  const url = withParams(`https://api.inaturalist.org/${address}`, params);
  try {
    return await json<T>(url);
  } catch (error) {
    if (!(error instanceof SourceError) || error.status !== 429) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return json<T>(url);
  }
}

/** 어느 언어로든 이름이 `name`인 생물. 같은 이름이 여럿이면 사진이 가장 많은 것이다. */
async function taxonOf(name: string, locale: string): Promise<number | undefined> {
  const { results } = await nature<{ results: Taxon[] }>("v1/taxa/autocomplete", {
    q: name,
    locale,
    per_page: 10,
  });
  return results
    .filter((taxon) =>
      [taxon.matched_term, taxon.name, taxon.preferred_common_name].some(
        (term) => term?.toLowerCase() === name,
      ),
    )
    .sort((a, b) => b.observations_count - a.observations_count)[0]?.id;
}

export const inaturalist: Source = {
  ...open,
  kinds: ["photo"],
  async search(_key, { q, english, orientation, lang, page }) {
    let taxon: number | undefined;
    if (q) {
      taxon = await taxonOf(q, lang);
      if (!taxon && english && english !== q) taxon = await taxonOf(english, lang);
      if (!taxon) return nothing;
    }
    const answer = await nature<{ total_results: number; results: Observation[] }>(
      "v2/observations",
      {
        photo_license: "cc0",
        order_by: "votes",
        locale: lang,
        page,
        per_page: pageSize,
        ...(taxon && { taxon_id: taxon }),
        fields:
          "(uri:!t,photos:(id:!t,url:!t,license_code:!t,original_dimensions:(width:!t,height:!t))," +
          "user:(login:!t,name:!t),taxon:(name:!t,preferred_common_name:!t))",
      },
    );
    return {
      items: answer.results.flatMap(({ uri, photos, user, taxon: named }) => {
        const photo = photos.find(({ license_code }) => license_code === "cc0");
        const size = photo?.original_dimensions;
        // 주소는 `…/photos/<번호>/square.<확장자>`다. 크기 이름만 바꾸면 다른 크기가 온다.
        const type = photo?.url.match(/\/square\.(jpe?g|png)/i)?.[1];
        if (!photo || !size || !type || !faces(size, orientation)) return [];
        return {
          source: "inaturalist" as const,
          id: `${photo.id}.${type}`,
          title: named?.preferred_common_name ?? named?.name ?? "",
          author: user.name || user.login,
          authorUrl: `https://www.inaturalist.org/people/${encodeURIComponent(user.login)}`,
          pageUrl: uri,
          thumb: photo.url.replace("/square.", "/small."),
          preview: photo.url.replace("/square.", "/medium."),
          ...size,
        };
      }),
      next: page * pageSize < answer.total_results ? page + 1 : null,
    };
  },
  async file(_key, id) {
    const [, photo, type] = id.match(/^(\d+)\.(\w+)$/) ?? [];
    return photo
      ? `https://inaturalist-open-data.s3.amazonaws.com/photos/${photo}/original.${type}`
      : null;
  },
};

// ---- ambientCG: https://docs.ambientcg.com/api/ ----
// 종이, 나무, 대리석 같은 배경 질감. 격자에는 공에 입힌 작은 그림을, 넣기 판과 슬라이드에는 평평한 그림을 쓴다.

type Material = {
  assetId: string;
  displayName: string;
  shortLink: string;
  maps: string[];
  previewImage: Record<string, string>;
};

const materialUrl = (id: string) =>
  `https://acg-media.struffelproductions.com/file/ambientCG-Web/media/surface-preview/${id}/${id}_SQ_Color.jpg`;

export const ambientcg: Source = {
  ...open,
  kinds: ["texture"],
  async search(_key, { q, english, orientation, page }) {
    // 크기를 알려 주지 않는 정사각형 그림이라 방향을 고르면 뺀다.
    if ((q && !english) || orientation !== "any") return nothing;
    const answer = await json<{ numberOfResults: number; foundAssets: Material[] }>(
      withParams("https://ambientcg.com/api/v2/full_json", {
        type: "Material",
        sort: "popular",
        include: "displayData,imageData",
        q: materialWords(english),
        limit: pageSize,
        offset: (page - 1) * pageSize,
      }),
    );
    return {
      items: answer.foundAssets
        .filter((asset) => asset.maps?.includes("color"))
        .map((asset) => ({
          source: "ambientcg",
          id: asset.assetId,
          title: asset.displayName,
          author: "ambientCG",
          authorUrl: "https://ambientcg.com/",
          pageUrl: asset.shortLink,
          thumb: asset.previewImage["256-PNG"],
          preview: materialUrl(asset.assetId),
          width: 0,
          height: 0,
        })),
      next: page * pageSize < answer.numberOfResults ? page + 1 : null,
    };
  },
  file: async (_key, id) => materialUrl(id),
};

// ---- Poly Haven: https://polyhaven.com/our-api ----
// 하늘과 풍경, 실내 파노라마와 배경 질감. 목록은 미리 받아 둔 polyhaven.json에서 찾는다(`vp run polyhaven`).

/** 인기 순. [이름표, 이름, 만든 사람, 찾을 말, 텍스처면 1] */
type Haven = [id: string, name: string, author: string, words: string, texture: number];

/** "skies"와 "sky"를 같은 말로 본다. */
const singular = (word: string) => word.replace(/ies$/, "y").replace(/(?<=\w{2}[^s])s$/, "");
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(singular);
const havens = (polyhavenList as Haven[]).map(([id, name, author, words, texture]) => ({
  id,
  texture: texture === 1,
  name,
  author,
  words: new Set(wordsOf(`${name} ${words}`)),
}));

const havenUrl = (id: string, height: number) =>
  `https://cdn.polyhaven.com/asset_img/primary/${id}.png?height=${height}&format=jpg`;

export const polyhaven: Source = {
  ...open,
  kinds: ["photo", "texture"],
  async search(_key, { q, english, kind, orientation, page }) {
    // 모두 가로 그림이다.
    if ((q && !english) || orientation === "portrait") return nothing;
    const wanted = wordsOf(materialWords(english));
    const found = havens.filter(
      ({ words, texture }) =>
        texture === (kind === "texture") && wanted.every((word) => words.has(word)),
    );
    return {
      items: found.slice((page - 1) * pageSize, page * pageSize).map(({ id, name, author }) => ({
        source: "polyhaven",
        id,
        title: name,
        author,
        authorUrl: `https://polyhaven.com/a/${id}`,
        pageUrl: `https://polyhaven.com/a/${id}`,
        thumb: havenUrl(id, 240),
        preview: havenUrl(id, 480),
        width: 1920,
        height: 960,
      })),
      next: page * pageSize < found.length ? page + 1 : null,
    };
  },
  file: async (_key, id) => (havens.some((haven) => haven.id === id) ? havenUrl(id, 960) : null),
};

// ---- NASA: https://images.nasa.gov/docs/images.nasa.gov_api_docs.pdf ----
// NASA가 만든 것은 저작권이 없다. 남의 것을 허락받아 실은 것은 설명에 저작권을 적으므로 뺀다. 설명까지 뒤지면 엉뚱한 위성
// 사진이 섞여서("meeting"에 토성의 달) 꼬리표에서만 찾는다.

type NasaItem = {
  data: [{ nasa_id: string; title: string; center?: string; description?: string }];
  links?: { href: string; width?: number; height?: number }[];
};

const secure = (address: string) => address.replace(/^http:/, "https:");

export const nasa: Source = {
  ...open,
  kinds: ["photo"],
  async search(_key, { english, orientation, page }) {
    if (!english) return nothing;
    const { collection } = await json<{
      collection: { items: NasaItem[]; metadata: { total_hits: number } };
    }>(
      withParams("https://images-api.nasa.gov/search", {
        keywords: english,
        media_type: "image",
        page,
        page_size: pageSize,
      }),
    );
    return {
      items: collection.items.flatMap(({ data: [about], links = [] }) => {
        const image = (size: string) => links.find(({ href }) => href.endsWith(`~${size}.jpg`));
        const small = image("small") ?? image("thumb");
        const large = image("orig") ?? image("large") ?? image("medium") ?? small;
        const size = { width: large?.width ?? 0, height: large?.height ?? 0 };
        if (!small || !size.width || !isPhotoId(about.nasa_id) || !faces(size, orientation))
          return [];
        if (/copyright|©|\(c\)/i.test(`${about.title} ${about.description}`)) return [];
        return {
          source: "nasa" as const,
          id: about.nasa_id,
          title: about.title,
          author: about.center ? `NASA ${about.center}` : "NASA",
          authorUrl: "https://www.nasa.gov/",
          pageUrl: `https://images.nasa.gov/details/${about.nasa_id}`,
          thumb: secure(small.href),
          preview: secure((image("medium") ?? small).href),
          ...size,
        };
      }),
      next: page * pageSize < collection.metadata.total_hits ? page + 1 : null,
    };
  },
  async file(_key, id) {
    const answer = await jsonOrNull<{ collection: { items: { href: string }[] } }>(
      new URL(`https://images-api.nasa.gov/asset/${id}`),
    );
    const files = answer?.collection.items.map(({ href }) => href) ?? [];
    // 원본은 수십 MB일 수 있어 마지막에 쓴다.
    const best = ["large", "medium", "orig"].flatMap(
      (size) => files.find((href) => href.endsWith(`~${size}.jpg`)) ?? [],
    )[0];
    return best ? secure(best) : null;
  },
};

// ---- 클리블랜드 미술관: https://openaccess-api.clevelandart.org/ ----

type ArtFile = { url: string; width: string; height: string; filesize: string };
type Artwork = {
  id: number;
  title: string;
  url: string;
  creators?: { description: string }[];
  images: { web?: ArtFile; print?: ArtFile } | null;
};

const artworks = "https://openaccess-api.clevelandart.org/api/artworks/";
/** 슬라이드에 넣을 명화의 크기 한도. 넘으면 작은 그림을 준다. */
const artBytes = 4 * 1024 * 1024;

export const cleveland: Source = {
  ...open,
  kinds: ["illustration"],
  async search(_key, { q, english, orientation, page }) {
    if (q && !english) return nothing;
    const answer = await json<{ info: { total: number }; data: Artwork[] }>(
      withParams(artworks, {
        cc0: "",
        has_image: 1,
        limit: pageSize,
        skip: (page - 1) * pageSize,
        fields: "id,title,url,creators,images",
        // 조각과 그릇은 그림이 아니라 유물 사진이다.
        type: "Painting",
        ...(english && { q: english }),
      }),
    );
    return {
      items: answer.data.flatMap(({ id, title, url, creators, images }) => {
        const web = images?.web;
        const size = { width: Number(web?.width), height: Number(web?.height) };
        if (!web || !faces(size, orientation)) return [];
        return {
          source: "cleveland" as const,
          id: String(id),
          title,
          // "Vincent van Gogh (Dutch, 1853–1890)"에서 이름만.
          author: creators?.[0]?.description.replace(/\s*\(.*$/, "") || "Cleveland Museum of Art",
          authorUrl: url,
          pageUrl: url,
          thumb: web.url,
          preview: web.url,
          ...size,
        };
      }),
      next: page * pageSize < answer.info.total ? page + 1 : null,
    };
  },
  async file(_key, id) {
    const answer = await jsonOrNull<{ data: Artwork }>(new URL(id, artworks));
    const { web, print } = answer?.data.images ?? {};
    return (print && Number(print.filesize) <= artBytes ? print : web)?.url ?? null;
  },
};

// ---- Wellcome Collection: https://developers.wellcomecollection.org/ ----
// 옛 식물·동물 도감, 지도, 판화.

type WellcomeImage = {
  id: string;
  aspectRatio: number;
  thumbnail: { url: string };
  source: { id: string; title: string };
};

const wellcomeUrl = (id: string, side: number) =>
  `https://iiif.wellcomecollection.org/image/${id}/full/!${side},${side}/0/default.jpg`;

export const wellcome: Source = {
  ...open,
  kinds: ["illustration"],
  async search(_key, { english, orientation, page }) {
    if (!english) return nothing;
    const answer = await json<{ totalPages: number; results: WellcomeImage[] }>(
      withParams("https://api.wellcomecollection.org/catalogue/v2/images", {
        query: english,
        "locations.license": "cc-0,pdm",
        page,
        pageSize,
      }),
    );
    return {
      items: answer.results.flatMap(({ id, aspectRatio, thumbnail, source }) => {
        const file = thumbnail.url.match(/\/image\/([^/]+)\/info\.json$/)?.[1];
        // 긴 변을 2,000px로 받는다(file).
        const size = {
          width: Math.round(2000 * Math.min(1, aspectRatio)),
          height: Math.round(2000 / Math.max(1, aspectRatio)),
        };
        if (!file || !isPhotoId(file) || !faces(size, orientation)) return [];
        const pageUrl = `https://wellcomecollection.org/works/${source.id}/images?id=${id}`;
        return {
          source: "wellcome" as const,
          id: file,
          title: source.title,
          author: "Wellcome Collection",
          authorUrl: pageUrl,
          pageUrl,
          thumb: wellcomeUrl(file, 400),
          preview: wellcomeUrl(file, 800),
          ...size,
        };
      }),
      next: page < answer.totalPages ? page + 1 : null,
    };
  },
  file: async (_key, id) => wellcomeUrl(id, 2000),
};

// ---- PhyloPic: https://api-docs.phylopic.org/v2/ ----
// 생물의 검은 실루엣(바탕이 투명한 PNG).

type PhyloFile = { href: string; sizes: string };
type PhyloImage = {
  uuid: string;
  attribution: string | null;
  _links: {
    self: { title: string };
    contributor: { title: string };
    thumbnailFiles: PhyloFile[];
    /** 큰 것부터. */
    rasterFiles: PhyloFile[];
  };
};

const phylopicUrl = "https://api.phylopic.org/images";

export const phylopic: Source = {
  ...open,
  kinds: ["illustration"],
  async search(_key, { english, orientation, page }) {
    if (!english) return nothing;
    // 저작자를 적으라는 것, 상업에 쓰지 말라는 것, 같은 조건으로 나누라는 것을 뺀다.
    const filter = {
      filter_name: english,
      filter_license_by: "false",
      filter_license_nc: "false",
      filter_license_sa: "false",
    };
    // 쪽을 받으려면 지금 자료의 판 번호(build)를 먼저 알아야 한다.
    const { build, totalPages } = await json<{ build: number; totalPages: number }>(
      withParams(phylopicUrl, filter),
    );
    if (page > totalPages) return nothing;
    const answer = await json<{ _embedded: { items: PhyloImage[] } }>(
      withParams(phylopicUrl, { ...filter, build, page: page - 1, embed_items: "true" }),
    );
    return {
      items: answer._embedded.items.flatMap(({ uuid, attribution, _links: links }) => {
        const [width, height] = links.rasterFiles[0].sizes.split("x").map(Number);
        if (!faces({ width, height }, orientation)) return [];
        const pageUrl = `https://www.phylopic.org/images/${uuid}`;
        return {
          source: "phylopic" as const,
          id: uuid,
          title: links.self.title,
          author: attribution || links.contributor.title,
          authorUrl: pageUrl,
          pageUrl,
          thumb: links.thumbnailFiles[0].href,
          preview: links.rasterFiles.at(-1)!.href,
          width,
          height,
        };
      }),
      next: page < totalPages ? page + 1 : null,
    };
  },
  async file(_key, id) {
    const image = await jsonOrNull<PhyloImage>(new URL(`${phylopicUrl}/${id}`));
    return image?._links.rasterFiles[0].href ?? null;
  },
};
