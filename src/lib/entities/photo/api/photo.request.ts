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
  const response = await fetcher(`${photosUrl}/${photoKey(photo)}`);
  if (!response.ok) throw await apiErrorOf(response, t("photo.fileFailed"));
  return response.blob();
}
