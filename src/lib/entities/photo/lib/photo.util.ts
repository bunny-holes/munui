import type { Photo, PhotoKind, PhotoOrientation, PhotoSource } from "../model/types.js";

/** 사진을 찾고 받는 Worker 주소. 화면과 같은 곳에 있다. */
export const photosUrl = "/api/photos";

export const photoSources = [
  "unsplash",
  "pixabay",
  "pexels",
  "openverse",
  "visitkorea",
  "inaturalist",
  "polyhaven",
  "ambientcg",
  "nasa",
  "cleveland",
  "wellcome",
  "phylopic",
  "wikimedia",
] as const satisfies readonly PhotoSource[];
export const photoKinds = [
  "photo",
  "illustration",
  "texture",
] as const satisfies readonly PhotoKind[];
export const photoOrientations = [
  "any",
  "landscape",
  "portrait",
] as const satisfies readonly PhotoOrientation[];

/** 검색어 글자 수 한도. Pixabay의 한도다. */
export const photoQueryMax = 100;

/** 제공처의 이름과 첫 페이지. Pixabay와 Pexels는 결과를 보일 때 출처를 밝히라고 한다. */
export const photoSourceInfo: Record<PhotoSource, { name: string; url: string }> = {
  unsplash: {
    name: "Unsplash",
    url: "https://unsplash.com/?utm_source=munui&utm_medium=referral",
  },
  pixabay: { name: "Pixabay", url: "https://pixabay.com/" },
  pexels: { name: "Pexels", url: "https://www.pexels.com/" },
  openverse: { name: "Openverse", url: "https://openverse.org/" },
  visitkorea: { name: "한국관광공사 포토코리아", url: "https://phoko.visitkorea.or.kr/" },
  inaturalist: { name: "iNaturalist", url: "https://www.inaturalist.org/" },
  polyhaven: { name: "Poly Haven", url: "https://polyhaven.com/" },
  ambientcg: { name: "ambientCG", url: "https://ambientcg.com/" },
  nasa: { name: "NASA", url: "https://images.nasa.gov/" },
  cleveland: { name: "Cleveland Museum of Art", url: "https://www.clevelandart.org/" },
  wellcome: { name: "Wellcome Collection", url: "https://wellcomecollection.org/" },
  phylopic: { name: "PhyloPic", url: "https://www.phylopic.org/" },
  wikimedia: { name: "Wikimedia Commons", url: "https://commons.wikimedia.org/" },
};

export const photoKey = (photo: Pick<Photo, "source" | "id">): string =>
  `${photo.source}/${photo.id}`;

/** 제공처의 사진 번호로 읽을 글. 제공처 주소의 한 칸에 그대로 넣으므로 `/`나 `:`가 없어야 한다. */
export const isPhotoId = (id: string): boolean => /^[\w-][\w.-]{0,99}$/.test(id);

/** 넣는 크기 단계: 16:9 슬라이드(960×540pt)에 대한 비율(%). */
export const photoScales = [25, 50, 75, 100] as const;
export const photoScale = 50;

/** 비율을 지키며 슬라이드의 `scale`% 상자 안에 맞춘 크기(pt). */
export function photoBox(
  { width, height }: Pick<Photo, "width" | "height">,
  scale: number,
): { width: number; height: number } {
  const ratio = Math.min((960 * scale) / 100 / width, (540 * scale) / 100 / height);
  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
}
