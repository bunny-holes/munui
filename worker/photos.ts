// 스톡 사진 찾기와 받기. 제공처의 열쇠를 숨기고, 그림을 Office.js가 읽을 수 있게 같은 주소로 내준다. 받는 것은 제공처와
// 사진 번호뿐이라 아무 주소나 대신 받아 주지 않는다. 답은 하루 동안 Cloudflare 캐시에 둔다(Pixabay의 조건).
import { Hono } from "hono";
import * as v from "valibot";
import type { Photo, PhotoPage, PhotoSource } from "../src/lib/entities/photo/model/types.js";
import { photoKey, photoSources } from "../src/lib/entities/photo/lib/photo.util.js";
import { toEnglish } from "../src/lib/shared/meaning/lib/meaning.util.js";
import { only, refuse, slowDown, type App } from "./api.js";
import { SourceError, userAgent, type Found, type Query } from "./photo-source.js";
import { sources } from "./photo-sources.js";
import { toKorean, words } from "./photo-words.js";
import { photoFile, photoMark, photoQuery } from "./schemas.js";

const day = 24 * 60 * 60;
/** 담아 두는 답의 판. 답의 내용을 바꾸면 올려서 앞서 담은 답을 쓰지 않게 한다. */
const answerForm = "4";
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

/** R2에 둔 목록을 새로 받을 때까지의 날수. 검색어가 없는 인기 사진은 날마다 바뀐다. */
const listDays = (query: Query) => (query.q ? 30 : 1);

/**
 * 한도가 빠듯한 제공처의 목록. 한 번 찾은 것은 R2에 두고 모든 사람과 지역이 같이 쓴다. 그림은 두지 않고 주소만 둔다. 검색어는
 * 읽을 수 없게 해시로 바꿔 이름으로 쓴다. 새로 받지 못하면 오래된 목록이라도 보인다.
 */
async function listed(
  bucket: R2Bucket,
  source: PhotoSource,
  query: Query,
  search: () => Promise<Found>,
): Promise<Found> {
  const wanted = new TextEncoder().encode(`${query.kind} ${query.english ?? query.q}`);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", wanted));
  const words = Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const name = `lists/${answerForm}/${source}/${words}/${query.page}.json`;
  const kept = await bucket.get(name);
  const old = kept && (await kept.json<Found>());
  if (old && Date.now() - kept.uploaded.getTime() < listDays(query) * day * 1000) return old;
  try {
    const found = await search();
    if (found.items.length > 0) await bucket.put(name, JSON.stringify(found)).catch(console.error);
    return found;
  } catch (error) {
    if (!old) throw error;
    console.error(String(error));
    return old;
  }
}

/**
 * 작은 그림을 무늬 서버가 R2에 두고 내주는 곳. 이 둘은 브라우저가 담아 두지 못하게 답하고 많이 받으면 막으므로, 여러 사람이
 * 같은 것을 찾아도 제공처에는 한 번만 가게 한다.
 */
const relayed: ReadonlySet<PhotoSource> = new Set(["pixabay", "wikimedia"]);

/** 무늬가 만든 주소라는 표시. 이것이 없으면 아무 그림이나 남의 사진 번호로 저장하게 할 수 있다. */
async function signOf(secret: string, name: string, from: string): Promise<string> {
  const text = new TextEncoder();
  const hash = { name: "HMAC", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("raw", text.encode(secret), hash, false, ["sign"]);
  const sign = await crypto.subtle.sign("HMAC", key, text.encode(`${name} ${from}`));
  return Array.from(new Uint8Array(sign, 0, 16), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/** 작은 그림의 주소를 무늬 서버의 것으로 바꾼다. Pixabay는 찾을 때마다 주소를 바꾸므로 사진 번호로 부른다. */
async function relay(photo: Photo, secret: string | undefined): Promise<Photo> {
  if (!secret || !relayed.has(photo.source)) return photo;
  const name = photoKey(photo);
  const asked = new URLSearchParams({
    from: photo.thumb,
    sign: await signOf(secret, name, photo.thumb),
  });
  return { ...photo, thumb: `/api/photos/thumb/${name}?${asked.toString()}` };
}

/** 여러 제공처의 사진을 번갈아 하나씩 놓는다. */
function interleave(lists: Photo[][]): Photo[] {
  const longest = Math.max(0, ...lists.map((list) => list.length));
  return Array.from({ length: longest }, (_, at) => lists.flatMap((list) => list[at] ?? [])).flat();
}

/** 여러 제공처에서 한꺼번에 찾는다. `without`의 제공처에는 묻지 않는다. */
export async function findPhotos(
  env: App["Bindings"],
  origin: string,
  input: Record<string, string | undefined>,
  without: readonly PhotoSource[] = [],
): Promise<PhotoPage> {
  const { source: chosen, ...query } = v.parse(photoQuery, input);
  const english = query.en || toEnglish(query.q, words);
  const korean = toKorean(query.q, english);
  // 쓸 수 있는 제공처를 한꺼번에 찾는다. 하나가 막혀도 나머지를 보이고, 캐시는 제공처마다 따로 둔다.
  const able = photoSources.flatMap((source) => {
    const key = sources[source].key(env);
    return key !== undefined &&
      !without.includes(source) &&
      sources[source].kinds.includes(query.kind)
      ? [{ source, key }]
      : [];
  });
  const asked = able.filter(({ source }) => !chosen || source === chosen);
  const answers = await Promise.allSettled(
    asked.map(async ({ source, key }) => {
      const url = new URL(`/api/photos/${source}`, origin);
      url.search = new URLSearchParams({
        ...query,
        page: String(query.page),
        form: answerForm,
      }).toString();
      const response = await daily(url, async () => {
        const wanted = { ...query, english, korean };
        const search = () => sources[source].search(key, wanted);
        return Response.json(
          await (sources[source].scarce ? listed(env.THUMBS, source, wanted, search) : search()),
        );
      });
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
  const late = (photo: Photo) => {
    const { archive = false } = sources[photo.source];
    return typeof archive === "function" ? archive(photo, { ...query, english, korean }) : archive;
  };
  const lists = (archive: boolean) =>
    found.map((answer) => answer.items.filter((photo) => late(photo) === archive));
  const items = [...interleave(lists(false)), ...interleave(lists(true))];
  return {
    items: await Promise.all(items.map((photo) => relay(photo, env.PIXABAY_KEY))),
    next: found.some((answer) => answer.next !== null) ? query.page + 1 : null,
    roomy: found.every((answer) => answer.roomy !== false),
    sources: found.filter((answer) => answer.items.length > 0).map((answer) => answer.source),
    offered: able.flatMap(({ source }) =>
      // 자주 막히는 곳은 이번에 찾은 것이 있을 때만 고르게 한다.
      !sources[source].unsteady ||
      source === chosen ||
      found.some((answer) => answer.source === source && answer.items.length > 0)
        ? [source]
        : [],
    ),
  };
}

export const photos = new Hono<App>()
  .get("/", async (c) => {
    await slowDown(c, c.env.PHOTO_LIMIT, "photo_too_often");
    const page = await findPhotos(c.env, c.req.url, c.req.query());
    // 같은 검색을 되풀이하면 브라우저에 담아 둔 답을 쓴다.
    if (page.items.length > 0) c.header("Cache-Control", "private, max-age=600");
    return c.json(page);
  })
  .all("/", only("GET"))
  .get("/thumb/:source/:id", async (c) => {
    const wanted = v.safeParse(photoFile, c.req.param());
    const from = c.req.query("from") ?? "";
    const secret = c.env.PIXABAY_KEY;
    if (!wanted.success || !secret) throw refuse(404, "not_found");
    const name = photoKey(wanted.output);
    if (c.req.query("sign") !== (await signOf(secret, name, from))) throw refuse(404, "not_found");
    try {
      return await daily(
        new URL(`/api/photos/thumb/${name}`, c.req.url),
        async () => {
          const kept = await c.env.THUMBS.get(name);
          if (kept)
            return new Response(kept.body, {
              headers: { "Content-Type": kept.httpMetadata?.contentType ?? "image/jpeg" },
            });
          const image = await fetch(from, { headers: { "User-Agent": userAgent } });
          const contentType = image.headers.get("Content-Type") ?? "";
          if (!image.ok || !/^image\/(?:jpeg|png|webp|gif)/.test(contentType))
            throw new SourceError(image.status, `${name} thumb`);
          const bytes = await image.arrayBuffer();
          // 두지 못해도 그림은 보인다.
          await c.env.THUMBS.put(name, bytes, { httpMetadata: { contentType } }).catch(
            console.error,
          );
          return new Response(bytes, { headers: { "Content-Type": contentType } });
        },
        365 * day,
      );
    } catch (error) {
      // 서버가 막히면 그 한 장은 브라우저가 제공처에서 바로 받는다.
      console.error(String(error));
      return c.redirect(from);
    }
  })
  .all("/thumb/:source/:id", only("GET"))
  .get("/:source/:id", async (c) => {
    await slowDown(c, c.env.PHOTO_LIMIT, "photo_too_often");
    const wanted = v.safeParse(photoFile, c.req.param());
    if (!wanted.success) throw refuse(404, "not_found");
    const { source, id } = wanted.output;
    const key = sources[source].key(c.env);
    if (key === undefined) throw refuse(404, "photo_missing");
    if (sources[source].direct) {
      const mark = v.parse(photoMark, c.req.query("ixid"));
      const file = await sources[source].file(key, id, mark).catch(sourceFailed);
      if (!file) throw refuse(404, "photo_missing");
      return c.redirect(file);
    }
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
