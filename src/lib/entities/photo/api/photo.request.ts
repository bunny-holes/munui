import { apiErrorOf, t } from "../../../shared/i18n/index.js";
import { englishOf } from "../../../shared/meaning/index.js";
import { photoKey, photosUrl } from "../lib/photo.util.js";
import type { Photo, PhotoPage, PhotoSearch } from "../model/types.js";

/** 사진을 한 쪽 찾는다. */
export async function searchPhotos(
  { query, kind, source, language, page }: PhotoSearch,
  fetcher: typeof fetch = fetch,
): Promise<PhotoPage> {
  const params = new URLSearchParams({ q: query, kind, lang: language });
  if (source) params.set("source", source);
  const english = await englishOf(query, language, fetcher);
  if (english) params.set("en", english);
  if (page > 1) params.set("page", String(page));
  const response = await fetcher(`${photosUrl}?${params}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw await apiErrorOf(response, t("photo.searchFailed"));
  return (await response.json()) as PhotoPage;
}

/** 슬라이드에 넣을 큰 파일을 받는다. */
export async function fetchPhoto(photo: Photo, fetcher: typeof fetch = fetch): Promise<Blob> {
  // Unsplash는 어느 검색에서 받았는지를 그림 주소의 표시로 센다.
  const mark = photo.source === "unsplash" && new URL(photo.thumb).searchParams.get("ixid");
  const response = await fetcher(
    `${photosUrl}/${photoKey(photo)}${mark ? `?ixid=${encodeURIComponent(mark)}` : ""}`,
  );
  if (!response.ok) throw await apiErrorOf(response, t("photo.fileFailed"));
  return response.blob();
}
