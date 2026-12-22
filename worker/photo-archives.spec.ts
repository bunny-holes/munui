// 열쇠 없는 자료실을 가짜 답으로 시험한다. 답은 2026년 12월에 실제로 받은 것을 줄인 모양이다.
import { afterEach, expect, it, vi } from "vite-plus/test";
import {
  ambientcg,
  cleveland,
  inaturalist,
  nasa,
  phylopic,
  polyhaven,
  wellcome,
} from "./photo-archives.js";
import type { Query } from "./photo-source.js";

const query: Query = {
  q: "여우",
  english: "fox",
  korean: "여우",
  kind: "photo",
  orientation: "any",
  lang: "ko",
  page: 1,
};

/** 주소를 보고 답하는 fetch. 받은 주소를 남긴다. */
function upstream(answer: (url: URL) => unknown) {
  const calls: URL[] = [];
  vi.stubGlobal("fetch", async (input: URL) => {
    calls.push(new URL(input));
    return Response.json(answer(new URL(input)));
  });
  return calls;
}
afterEach(() => vi.unstubAllGlobals());

it("iNaturalist: 이름이 똑같은 생물의 CC0 사진만 찾는다", async () => {
  const photo = (id: number, license_code: string) => ({
    id,
    url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/square.jpeg`,
    license_code,
    original_dimensions: { width: 2000, height: 1545 },
  });
  const calls = upstream((url) =>
    url.pathname.includes("autocomplete")
      ? {
          results: [
            { id: 1, name: "Phyllanthaceae", matched_term: "여우주머니과", observations_count: 9 },
            { id: 42069, name: "Vulpes vulpes", matched_term: "여우", observations_count: 5 },
          ],
        }
      : {
          total_results: 31,
          results: [
            {
              uri: "https://www.inaturalist.org/observations/7",
              photos: [photo(1, "cc-by-nc"), photo(2, "cc0")],
              user: { login: "ann", name: null },
              taxon: { name: "Vulpes vulpes", preferred_common_name: "여우" },
            },
          ],
        },
  );
  const found = await inaturalist.search("", query);
  expect(calls[1].searchParams.get("taxon_id")).toBe("42069");
  expect(calls[1].searchParams.get("photo_license")).toBe("cc0");
  expect(found.next).toBe(2);
  expect(found.items).toMatchObject([
    { id: "2.jpeg", title: "여우", author: "ann", width: 2000, height: 1545 },
  ]);
  expect(await inaturalist.file("", "2.jpeg")).toBe(
    "https://inaturalist-open-data.s3.amazonaws.com/photos/2/original.jpeg",
  );
  expect(await inaturalist.file("", "x")).toBeNull();
});

it("iNaturalist: 비슷한 이름뿐이면 비운다", async () => {
  const calls = upstream(() => ({
    results: [{ id: 3, name: "Blattodea", matched_term: "Ship Cockroach", observations_count: 9 }],
  }));
  const found = await inaturalist.search("", { ...query, q: "배", english: "ship" });
  expect(found.items).toEqual([]);
  expect(calls.map((url) => url.searchParams.get("q"))).toEqual(["배", "ship"]);
});

it("iNaturalist: 요청이 많다고 막히면 한 번만 다시 묻는다", async () => {
  let blocked = 1;
  const fake = vi.fn(async () =>
    blocked-- > 0
      ? new Response("", { status: 429 })
      : Response.json({ total_results: 0, results: [] }),
  );
  vi.stubGlobal("fetch", fake);
  const popular = { ...query, q: "", english: "" };
  expect((await inaturalist.search("", popular)).items).toEqual([]);
  blocked = 2;
  await expect(inaturalist.search("", popular)).rejects.toThrow("429");
  expect(fake).toHaveBeenCalledTimes(4);
});

it("ambientCG: 배경이라는 말을 빼고 색 그림이 있는 질감을 찾는다", async () => {
  const asset = (assetId: string, maps: string[]) => ({
    assetId,
    displayName: assetId,
    shortLink: `https://ambientcg.com/a/${assetId}`,
    maps,
    previewImage: { "256-PNG": "https://acg-media.struffelproductions.com/a.png" },
  });
  const calls = upstream(() => ({
    numberOfResults: 2,
    foundAssets: [asset("Marble012", ["color"]), asset("Decal001", ["opacity"])],
  }));
  const found = await ambientcg.search("", { ...query, english: "marble background" });
  expect(calls[0].searchParams.get("q")).toBe("marble");
  expect(found.items.map((item) => item.id)).toEqual(["Marble012"]);
  expect(await ambientcg.file("", "Marble012")).toContain("/Marble012/Marble012_SQ_Color.jpg");
});

it("Poly Haven: 미리 받아 둔 목록에서 모든 낱말이 맞는 것을 찾는다", async () => {
  const calls = upstream(() => ({}));
  const sky = { ...query, english: "sky background" };
  const found = await polyhaven.search("", sky);
  expect(found.items).toHaveLength(30);
  expect(found.items[0]).toMatchObject({ source: "polyhaven", width: 1920, height: 960 });
  expect(found.next).toBe(2);
  expect((await polyhaven.search("", { ...sky, orientation: "portrait" })).items).toEqual([]);
  const floor = { ...query, english: "wood floor" };
  const names = async (kind: Query["kind"]) =>
    (await polyhaven.search("", { ...floor, kind })).items.map((item) => item.id);
  expect(await names("texture")).toContain("wood_floor");
  expect(await names("photo")).not.toContain("wood_floor");
  expect((await polyhaven.search("", { ...sky, english: "fox handshake" })).items).toEqual([]);
  expect(await polyhaven.file("", found.items[0].id)).toContain("height=960");
  expect(await polyhaven.file("", "no_such_asset")).toBeNull();
  expect(calls).toEqual([]);
});

it("NASA: 저작권을 적은 것을 빼고, 큰 파일은 https로 준다", async () => {
  const item = (nasa_id: string, description: string) => ({
    data: [{ nasa_id, title: "Earth", center: "JPL", description }],
    links: ["orig", "medium", "small"].map((size) => ({
      href: `http://images-assets.nasa.gov/image/${nasa_id}/${nasa_id}~${size}.jpg`,
      width: 1700,
      height: 2164,
    })),
  });
  upstream((url) => ({
    collection: url.pathname.startsWith("/asset/")
      ? {
          items: ["orig", "medium"].map((s) => ({
            href: `http://images-assets.nasa.gov/a~${s}.jpg`,
          })),
        }
      : {
          items: [item("PIA00342", "Galileo"), item("PIA1", "Copyright ESA"), item("a b", "")],
          metadata: { total_hits: 3 },
        },
  }));
  const found = await nasa.search("", query);
  expect(found.items).toMatchObject([{ id: "PIA00342", author: "NASA JPL", width: 1700 }]);
  expect(found.items[0].thumb).toMatch(/^https:.*~small\.jpg$/);
  expect(await nasa.file("", "PIA00342")).toBe("https://images-assets.nasa.gov/a~medium.jpg");
});

it("클리블랜드 미술관: 너무 큰 파일이면 작은 그림을 준다", async () => {
  let filesize = "1000";
  const art = () => ({
    id: 5,
    title: "Fox",
    url: "https://clevelandart.org/art/5",
    creators: [{ description: "Ann Lee (American, 1900–1980)" }],
    images: {
      web: { url: "https://cdn/web.jpg", width: "900", height: "600", filesize: "10" },
      print: { url: "https://cdn/print.jpg", width: "3400", height: "2267", filesize },
    },
  });
  upstream((url) =>
    url.pathname.endsWith("/5") ? { data: art() } : { info: { total: 1 }, data: [art()] },
  );
  const found = await cleveland.search("", query);
  expect(found).toMatchObject({ items: [{ id: "5", author: "Ann Lee", width: 900 }], next: null });
  expect(await cleveland.file("", "5")).toBe("https://cdn/print.jpg");
  filesize = "9000000";
  expect(await cleveland.file("", "5")).toBe("https://cdn/web.jpg");
});

it("Wellcome: 방향에 맞는 것만 남기고 IIIF 주소를 만든다", async () => {
  const image = (file: string, aspectRatio: number) => ({
    id: "az7",
    aspectRatio,
    thumbnail: { url: `https://iiif.wellcomecollection.org/image/${file}/info.json` },
    source: { id: "a8r", title: "A fox" },
  });
  upstream(() => ({ totalPages: 2, results: [image("V1", 0.5), image("V2", 2)] }));
  const found = await wellcome.search("", { ...query, orientation: "landscape" });
  expect(found).toMatchObject({ items: [{ id: "V2", width: 2000, height: 1000 }], next: 2 });
  expect(await wellcome.file("", "V2")).toContain("/image/V2/full/!2000,2000/0/default.jpg");
});

it("PhyloPic: 판 번호를 알아낸 다음 첫 쪽을 받는다", async () => {
  const calls = upstream((url) =>
    url.searchParams.has("page")
      ? {
          _embedded: {
            items: [
              {
                uuid: "9e632d6e-9251-493b-a0cf-ec90e0fbb46b",
                attribution: null,
                _links: {
                  self: { title: "Vulpes" },
                  contributor: { title: "Ann" },
                  thumbnailFiles: [{ href: "https://images.phylopic.org/t.png", sizes: "192x192" }],
                  rasterFiles: [
                    { href: "https://images.phylopic.org/l.png", sizes: "1536x1005" },
                    { href: "https://images.phylopic.org/s.png", sizes: "512x335" },
                  ],
                },
              },
            ],
          },
        }
      : { build: 564, totalPages: 1 },
  );
  const found = await phylopic.search("", query);
  expect(calls[1].searchParams.get("build")).toBe("564");
  expect(calls[1].searchParams.get("page")).toBe("0");
  expect(found).toMatchObject({
    items: [{ title: "Vulpes", author: "Ann", width: 1536, height: 1005 }],
    next: null,
  });
  expect(found.items[0].preview).toBe("https://images.phylopic.org/s.png");
});

it("영어로 옮기지 못한 말은 영어로만 찾는 곳에 묻지 않는다", async () => {
  const calls = upstream(() => ({}));
  for (const source of [ambientcg, nasa, cleveland, wellcome, phylopic])
    expect(await source.search("", { ...query, english: null })).toEqual({ items: [], next: null });
  expect(calls).toEqual([]);
});
