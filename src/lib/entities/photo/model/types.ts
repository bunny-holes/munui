/** 사진을 주는 곳. */
export type PhotoSource =
  | "unsplash"
  | "pixabay"
  | "pexels"
  | "openverse"
  | "visitkorea"
  | "inaturalist"
  | "polyhaven"
  | "ambientcg"
  | "nasa"
  | "cleveland"
  | "wellcome"
  | "phylopic"
  | "wikimedia";

/** 사진인지 그린 그림인지, 바탕에 까는 텍스처인지. */
export type PhotoKind = "photo" | "illustration" | "texture";

/** 찾은 사진 하나. 큰 파일은 `/api/photos/<source>/<id>`에서 받는다. */
export interface Photo {
  source: PhotoSource;
  id: string;
  /** 제공처가 붙인 설명이나 꼬리표. 없으면 빈 글이다. */
  title: string;
  author: string;
  authorUrl: string;
  /** 제공처의 사진 페이지. */
  pageUrl: string;
  /** 격자에 보일 작은 그림. */
  thumb: string;
  /** 넣기 판에 보일 그림. */
  preview: string;
  /** 원본의 크기(px). 제공처가 알려 주지 않으면 0이다. */
  width: number;
  height: number;
  /** 쓸 때 꼭 적어야 하는 출처. 있으면 넣거나 복사할 때 사진 안에 적는다. */
  credit?: string;
}

/** 찾는 조건. 검색어가 비면 제공처의 인기 사진이다. */
export interface PhotoSearch {
  query: string;
  kind: PhotoKind;
  /** 이 제공처에서만 찾는다. null이면 모든 제공처다. */
  source: PhotoSource | null;
  /** 사용자 언어. 제공처가 검색어를 이 언어로 읽는다. */
  language: string;
  page: number;
}

export interface PhotoPage {
  items: Photo[];
  /** 다음 쪽 번호. 끝이면 null. */
  next: number | null;
  /** 답한 제공처의 요청 한도가 모두 넉넉해, 뒤쪽을 멀리 앞서 받아도 되는지. */
  roomy: boolean;
  /** 이 쪽에 답한 제공처. */
  sources: PhotoSource[];
  /** 이 갈래에서 고를 수 있는 제공처. */
  offered: PhotoSource[];
}
