// 스톡 사진 찾기와 받기. 제공처의 열쇠를 숨기고, 그림을 Office.js가 읽을 수 있게 같은 주소로 내준다. 받는 것은 제공처와
// 사진 번호뿐이라 아무 주소나 대신 받아 주지 않는다. 답은 하루 동안 Cloudflare 캐시에 둔다(Pixabay의 조건).
import { Hono } from "hono";
import * as v from "valibot";
import type { Photo, PhotoPage, PhotoSource } from "../src/lib/entities/photo/model/types.js";
import { photoSources } from "../src/lib/entities/photo/lib/photo.util.js";
import { only, refuse, slowDown, type App } from "./api.js";
import { SourceError, userAgent, type Found } from "./photo-source.js";
import { sources } from "./photo-sources.js";
import { toEnglish, toKorean } from "./photo-words.js";
import { photoFile, photoQuery } from "./schemas.js";

const day = 24 * 60 * 60;
/** 담아 두는 답의 판. 답의 내용을 바꾸면 올려서 앞서 담은 답을 쓰지 않게 한다. */
const answerForm = "2";
/** 큰 파일의 크기 한도. 받는 그림은 긴 변이 2,000px 아래라 넉넉하다. */
const maxBytes = 12 * 1024 * 1024;

/** 제공처의 실패를 무늬의 거절로. */
function sourceFailed(error: unknown): never {
  if (!(error instanceof SourceError)) throw error;
  console.error(error.message);
  if (error.status === 429)
    throw refuse(429, "photo_too_often", undefined, { "Retry-After": "60" });
  throw refuse(502, "photo_unavailable");
}

/** 하루 캐시. 개발 서버와 시험에는 캐시가 없어 바로 만든다. */
async function daily(url: URL, make: () => Promise<Response>, keep = 600): Promise<Response> {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const hit = await cache?.match(url);
  // 제공처의 그림 주소는 하루만 살아서, 브라우저에는 짧게만 두게 한다.
  const send = (response: Response) => {
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", `private, max-age=${keep}`);
    return new Response(response.body, { headers });
  };
  if (hit) return send(hit);
  const made = await make();
  made.headers.set("Cache-Control", `public, max-age=${day}`);
  await cache?.put(url, made.clone());
  return send(made);
}

/**
 * 작은 그림을 무늬 서버가 R2에 두고 내주는 곳. 이 둘은 브라우저가 담아 두지 못하게 답하고 많이 받으면 막으므로, 여러
 * 사람이 같은 것을 찾아도 제공처에는 한 번만 가게 한다. 정한 모양의 주소만 받아 아무 주소나 대신 받아 주지 않는다.
 */
const relayed: Partial<Record<PhotoSource, { base: string; path: RegExp }>> = {
  pixabay: { base: "https://pixabay.com/get/", path: /^g[0-9a-f]+_340\.(?:jpe?g|png)$/ },
  wikimedia: {
    base: "https://thumb.wikimedia.org/wikipedia/commons/thumb/",
    path: /^[0-9a-f]\/[0-9a-f]{2}\/[^/]+\/[^/]*\d+px-[^/]+$/,
  },
};
const thumbs = "/api/photos/thumb/";

function relay(photo: Photo): Photo {
  const from = relayed[photo.source];
  const [address] = photo.thumb.split("?");
  if (!from || !address.startsWith(from.base)) return photo;
  const path = address.slice(from.base.length);
  return from.path.test(path) ? { ...photo, thumb: `${thumbs}${photo.source}/${path}` } : photo;
}

/** 여러 제공처의 사진을 번갈아 하나씩 놓는다. */
function interleave(lists: Photo[][]): Photo[] {
  const longest = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, at) => lists.flatMap((list) => list[at] ?? [])).flat();
}

export const photos = new Hono<App>()
  .get("/", async (c) => {
    await slowDown(c, c.env.PHOTO_LIMIT, "photo_too_often");
    const query = v.parse(photoQuery, c.req.query());
    const english = toEnglish(query.q);
    const korean = toKorean(query.q);
    // 쓸 수 있는 제공처를 한꺼번에 찾는다. 하나가 막혀도 나머지를 보이고, 캐시는 제공처마다 따로 둔다.
    const asked = photoSources.flatMap((source) => {
      const key = sources[source].key(c.env);
      return key !== undefined && sources[source].kinds.includes(query.kind)
        ? [{ source, key }]
        : [];
    });
    const answers = await Promise.allSettled(
      asked.map(async ({ source, key }) => {
        const url = new URL(`/api/photos/${source}`, c.req.url);
        url.search = new URLSearchParams({
          ...query,
          page: String(query.page),
          form: answerForm,
        }).toString();
        const response = await daily(url, async () =>
          Response.json(await sources[source].search(key, { ...query, english, korean })),
        );
        return { source, ...((await response.json()) as Found) };
      }),
    );
    const found = answers.flatMap((answer) => (answer.status === "fulfilled" ? answer.value : []));
    const failed = answers.flatMap((answer) =>
      answer.status === "rejected" ? [answer.reason as unknown] : [],
    );
    // 찾은 것이 없는데 막힌 곳이 있으면 "없음"이 아니라 까닭을 알려 다시 해 보게 한다.
    if (failed.length > 0 && found.every((answer) => answer.items.length === 0))
      sourceFailed(failed[0]);
    for (const error of failed) console.error(String(error));
    const lists = (archive: boolean) =>
      found
        .filter((answer) => Boolean(sources[answer.source].archive) === archive)
        .map((answer) => answer.items.map(relay));
    // 같은 검색을 되풀이하면 브라우저에 담아 둔 답을 쓴다.
    if (found.some((answer) => answer.items.length > 0))
      c.header("Cache-Control", "private, max-age=600");
    return c.json({
      items: [...interleave(lists(false)), ...interleave(lists(true))],
      next: found.some((answer) => answer.next !== null) ? query.page + 1 : null,
      sources: found.filter((answer) => answer.items.length > 0).map((answer) => answer.source),
    } satisfies PhotoPage);
  })
  .all("/", only("GET"))
  .get("/thumb/:source/*", async (c) => {
    const { pathname } = new URL(c.req.url);
    const source = c.req.param("source");
    const path = pathname.slice(thumbs.length + source.length + 1);
    const from = relayed[source as PhotoSource];
    if (!from?.path.test(path)) throw refuse(404, "not_found");
    const address = from.base + path;
    try {
      return await daily(
        new URL(pathname, c.req.url),
        async () => {
          const key = `${source}/${path}`;
          const kept = await c.env.THUMBS.get(key);
          if (kept)
            return new Response(kept.body, {
              headers: { "Content-Type": kept.httpMetadata?.contentType ?? "image/jpeg" },
            });
          const image = await fetch(address, { headers: { "User-Agent": userAgent } });
          const contentType = image.headers.get("Content-Type") ?? "";
          if (!image.ok || !/^image\/(?:jpeg|png|webp|gif)/.test(contentType))
            throw new SourceError(image.status, `${source} thumb`);
          const bytes = await image.arrayBuffer();
          // 두지 못해도 그림은 보인다.
          await c.env.THUMBS.put(key, bytes, { httpMetadata: { contentType } }).catch(
            console.error,
          );
          return new Response(bytes, { headers: { "Content-Type": contentType } });
        },
        365 * day,
      );
    } catch (error) {
      // 서버가 막히면 그 한 장은 브라우저가 제공처에서 바로 받는다.
      console.error(String(error));
      return c.redirect(address);
    }
  })
  .get("/:source/:id", async (c) => {
    await slowDown(c, c.env.PHOTO_LIMIT, "photo_too_often");
    const wanted = v.safeParse(photoFile, c.req.param());
    if (!wanted.success) throw refuse(404, "not_found");
    const { source, id } = wanted.output;
    const key = sources[source].key(c.env);
    if (key === undefined) throw refuse(404, "photo_missing");
    return daily(new URL(`/api/photos/${source}/${id}`, c.req.url), async () => {
      const file = await sources[source].file(key, id).catch(sourceFailed);
      if (!file) throw refuse(404, "photo_missing");
      // Poly Haven은 앱 이름을 밝히라고 한다.
      const image = await fetch(file, {
        headers: {
          Accept: "image/jpeg, image/png",
          "User-Agent": source === "polyhaven" ? "munui/1.0" : userAgent,
        },
      });
      // 한국관광공사는 "image/jpg"라고 답한다.
      const type = (image.headers.get("Content-Type")?.split(";")[0] ?? "").replace(
        "/jpg",
        "/jpeg",
      );
      const size = Number(image.headers.get("Content-Length") ?? 0);
      if (!image.ok || !["image/jpeg", "image/png"].includes(type) || size > maxBytes)
        throw refuse(502, "photo_unavailable");
      return new Response(image.body, { headers: { "Content-Type": type } });
    });
  })
  .all("/:source/:id", only("GET"));
