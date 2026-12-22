// 사진 API를 가짜 제공처로 시험한다. 제공처의 답은 문서에 있는 모양이다.
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type { PhotoPage } from "../src/lib/entities/photo/model/types.js";
import type { App } from "./api.js";
import { handleApi } from "./index.js";

// 미리 받아 둔 목록이라 가짜 fetch로는 비울 수 없다.
vi.mock("./polyhaven.json", () => ({ default: [] }));

const origin = "https://munui.xiyo.dev";
const hit = {
  id: 195893,
  pageURL: "https://pixabay.com/en/blossom-195893/",
  tags: "꽃, 봄",
  webformatURL: "https://pixabay.com/get/abc_640.jpg",
  largeImageURL: "https://pixabay.com/get/abc_1280.jpg",
  imageWidth: 4000,
  imageHeight: 2250,
  user: "Josch13",
  user_id: 48777,
};
const shot = {
  id: 2014422,
  width: 3024,
  height: 4032,
  url: "https://www.pexels.com/photo/2014422/",
  photographer: "Joey",
  photographer_url: "https://www.pexels.com/@joey",
  alt: "Rocks",
  src: {
    medium: "https://images.pexels.com/photos/2014422/m.jpeg",
    large: "https://images.pexels.com/photos/2014422/l.jpeg",
    large2x: "https://images.pexels.com/photos/2014422/l2.jpeg",
  },
};

const free = {
  pageid: 77,
  index: 1,
  title: "File:Coffee cup.svg",
  imageinfo: [
    {
      thumburl: "https://thumb.wikimedia.org/a/330px-Coffee_cup.svg.png",
      descriptionurl: "https://commons.wikimedia.org/wiki/File:Coffee_cup.svg",
      width: 1600,
      height: 900,
      extmetadata: { LicenseShortName: { value: "CC0" }, Artist: { value: "<a>gnokii</a>" } },
    },
  ],
};
const open = {
  id: "63807d59-9355-4ee8-b10f-7cc9d230597c",
  title: "Meeting",
  url: "https://cdn.stocksnap.io/img/960w/a.jpg",
  thumbnail: "https://api.openverse.org/v1/images/63807d59/thumb/",
  foreign_landing_url: "https://stocksnap.io/photo/a",
  creator: "Ann",
  creator_url: null,
  width: 1500,
  height: 1000,
};

/** 자료실들이 찾은 것이 없을 때의 답을 한데 모은 것. */
const none = {
  results: [],
  total_results: 0,
  foundAssets: [],
  numberOfResults: 0,
  collection: { items: [], metadata: { total_hits: 0 } },
};

/** 네 제공처가 한 장씩 주고, 나머지 자료실은 비어 있다. */
function everyone(url: URL): Response {
  if (url.hostname === "pixabay.com") return Response.json({ totalHits: 91, hits: [hit] });
  if (url.hostname === "api.pexels.com") return Response.json({ photos: [shot] });
  if (url.pathname.includes("auth_tokens"))
    return Response.json({ access_token: "token", expires_in: 3600 });
  if (url.hostname === "api.openverse.org")
    return Response.json({ page: 1, page_count: 1, results: [open] });
  if (url.hostname !== "commons.wikimedia.org") return Response.json(none);
  return Response.json({ query: { pages: [free] } });
}

/** 제공처 대신 답하는 fetch. 받은 주소와 머리를 남긴다. */
function upstream(answer: (url: URL) => Response) {
  const fake = vi.fn(async (input: URL | string, _init?: RequestInit) => answer(new URL(input)));
  vi.stubGlobal("fetch", fake);
  return fake;
}
const hosts = (fake: ReturnType<typeof upstream>) =>
  fake.mock.calls.map(([url]) => new URL(url).hostname);
const asked = (fake: ReturnType<typeof upstream>, host: string) =>
  new URL(fake.mock.calls.find(([url]) => new URL(url).hostname === host)![0]);

function get(path: string, bindings: Partial<App["Bindings"]> = {}, method = "GET") {
  return handleApi(new Request(`${origin}/api/photos${path}`, { method }), {
    PHOTO_LIMIT: { limit: async () => ({ success: true }) },
    PIXABAY_KEY: "pixabay-secret",
    PEXELS_KEY: "pexels-secret",
    ...bindings,
  } as App["Bindings"]);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GET /api/photos", () => {
  it("모든 제공처를 한 번에 찾아 번갈아 놓고 자료실은 뒤에 둔다. 열쇠는 답에 없다", async () => {
    const fake = upstream(everyone);
    const response = await get("?q=%20벚꽃%20%20길&lang=ko-KR", { OPENVERSE_KEY: "id:secret" });
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).not.toContain("secret");
    const found = JSON.parse(text) as PhotoPage;
    expect(found.items.map((item) => item.source)).toEqual([
      "pixabay",
      "pexels",
      "openverse",
      "wikimedia",
    ]);
    expect(found.sources).toEqual(["pixabay", "pexels", "openverse", "wikimedia"]);
    expect(found.next).toBe(2);
    expect(found.items[0]).toEqual({
      source: "pixabay",
      id: "195893",
      title: "꽃, 봄",
      author: "Josch13",
      authorUrl: "https://pixabay.com/users/Josch13-48777/",
      pageUrl: hit.pageURL,
      thumb: expect.stringMatching(/^\/api\/photos\/thumb\/pixabay\/195893\?from=.+&sign=\w{32}$/),
      preview: hit.webformatURL,
      width: 4000,
      height: 2250,
    });
    const pixabay = asked(fake, "pixabay.com").searchParams;
    expect([pixabay.get("q"), pixabay.get("lang")]).toEqual(["cherry blossom road", "en"]);
    expect(pixabay.get("safesearch")).toBe("true");
    expect(asked(fake, "api.pexels.com").searchParams.get("locale")).toBe("ko-KR");
    // 영어로 찾는 곳에는 옮긴 말을 보낸다.
    const commons = asked(fake, "commons.wikimedia.org").searchParams.get("gsrsearch");
    expect(commons).toContain("haslicense:unrestricted");
    expect(commons).toContain("cherry blossom road");
    const openverse = fake.mock.calls.find(([url]) => String(url).includes("/v1/images/"))![0];
    expect(new URL(openverse).searchParams.get("q")).toBe("cherry blossom road");
  });

  it("한 곳이 막혀도 나머지를 보이고, 모두 막히면 까닭을 알린다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    upstream((url) =>
      url.hostname === "pixabay.com" ? new Response("no", { status: 500 }) : everyone(url),
    );
    const found = (await (await get("?q=a")).json()) as PhotoPage;
    expect(found.sources).toEqual(["pexels", "wikimedia"]);
    upstream(() => new Response("no", { status: 500 }));
    expect((await get("?q=a")).status).toBe(502);
    upstream(() => new Response("limit", { status: 429 }));
    expect((await get("?q=a")).status).toBe(429);
  });

  it("Wikimedia가 붐비면 한 번만 다시 묻는다", async () => {
    let busy = 1;
    const only = { PIXABAY_KEY: undefined, PEXELS_KEY: undefined };
    const fake = upstream((url) =>
      url.hostname === "commons.wikimedia.org" && busy-- > 0
        ? Response.json({ error: { code: "cirrussearch-too-busy-error" } })
        : everyone(url),
    );
    const times = () => hosts(fake).filter((host) => host === "commons.wikimedia.org").length;
    expect((await get("?q=a", only)).status).toBe(200);
    expect(times()).toBe(2);
    vi.spyOn(console, "error").mockImplementation(() => {});
    busy = 2;
    expect((await get("?q=a", only)).status).toBe(502);
    expect(times()).toBe(4);
  });

  it("Openverse의 토큰 발급이 막히면 풀릴 때까지 다시 묻지 않는다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.resetModules();
    const { handleApi: fresh } = await import("./index.js");
    const fake = upstream((url) =>
      url.pathname.includes("auth_tokens")
        ? new Response("", { status: 429, headers: { "Retry-After": "3600" } })
        : everyone(url),
    );
    const env = {
      PHOTO_LIMIT: { limit: async () => ({ success: true }) },
      OPENVERSE_KEY: "id:secret",
    } as unknown as App["Bindings"];
    for (const q of ["a", "b"])
      expect((await fresh(new Request(`${origin}/api/photos?q=${q}`), env)).status).toBe(200);
    expect(hosts(fake).filter((host) => host === "api.openverse.org")).toHaveLength(1);
  });

  it("열쇠를 넣지 않은 제공처에는 묻지 않는다", async () => {
    const fake = upstream(everyone);
    await get("?q=a", { PIXABAY_KEY: undefined, PEXELS_KEY: undefined });
    expect(hosts(fake)).toContain("commons.wikimedia.org");
    for (const host of ["pixabay.com", "api.pexels.com", "api.openverse.org"])
      expect(hosts(fake)).not.toContain(host);
  });

  it("한국관광공사 사진에는 적어야 할 출처가 붙는다", async () => {
    const korea = (items: unknown, resultCode = "0000") =>
      Response.json({ response: { header: { resultCode }, body: { items, totalCount: 31 } } });
    const photo = {
      galTitle: "청풍문화유산단지",
      galWebImageUrl: "https://tong.visitkorea.or.kr/cms2/website/98/4139698.jpg",
      galPhotographer: "한국관광공사 김지호",
      galPhotographyLocation: "충청북도 제천시",
    };
    const keys = { PIXABAY_KEY: undefined, PEXELS_KEY: undefined, VISITKOREA_KEY: "a%2Bb%3D%3D" };
    const answer = (made: () => Response) =>
      upstream((url) => (url.hostname === "apis.data.go.kr" ? made() : Response.json(none)));
    const fake = answer(() => korea({ item: [photo] }));
    const found = (await (await get("?q=cherry%20blossom", keys)).json()) as PhotoPage;
    expect(found.items).toMatchObject([
      {
        source: "visitkorea",
        id: "4139698.jpg",
        author: "김지호",
        thumb: "https://tong.visitkorea.or.kr/cms/resource_photo/98/4139698_image3_1.jpg",
        preview: photo.galWebImageUrl,
        credit: "ⓒ한국관광공사 포토코리아-김지호",
      },
    ]);
    const params = asked(fake, "apis.data.go.kr").searchParams;
    expect([params.get("keyword"), params.get("serviceKey")]).toEqual(["벚꽃", "a+b=="]);
    vi.spyOn(console, "error").mockImplementation(() => {});
    answer(() => korea("", "22"));
    expect((await get("?q=벚꽃", keys)).status).toBe(502);
    answer(() => new Response("<OpenAPI_ServiceResponse/>"));
    expect((await get("?q=벚꽃", keys)).status).toBe(502);
  });

  it("한국관광공사는 제목이나 찍은 곳이 맞는 사진만 스톡 사진과 섞는다", async () => {
    const shotOf = (galTitle: string, number: number) => ({
      galTitle,
      galWebImageUrl: `https://tong.visitkorea.or.kr/cms2/website/98/${number}.jpg`,
      galPhotographer: "",
      galPhotographyLocation: "",
    });
    const item = [shotOf("말티재 전망대", 4139698), shotOf("커피 거리", 4139798)];
    upstream((url) =>
      url.hostname === "apis.data.go.kr"
        ? Response.json({
            response: { header: { resultCode: "0000" }, body: { items: { item }, totalCount: 2 } },
          })
        : everyone(url),
    );
    const found = (await (await get("?q=커피", { VISITKOREA_KEY: "key" })).json()) as PhotoPage;
    expect(found.items.map((photo) => photo.id)).toEqual([
      "195893",
      "2014422",
      "4139798.jpg",
      "4139698.jpg",
      "77",
    ]);
  });

  it("다른 낱말 가운데 든 말은 맞는 것으로 보지 않는다", async () => {
    const shotOf = (galTitle: string, number: number) => ({
      galTitle,
      galWebImageUrl: `https://tong.visitkorea.or.kr/cms2/website/98/${number}.jpg`,
      galPhotographer: "",
      galPhotographyLocation: "",
    });
    const item = [shotOf("국회의사당", 1), shotOf("국제 회의장", 2)];
    upstream((url) =>
      url.hostname === "apis.data.go.kr"
        ? Response.json({
            response: { header: { resultCode: "0000" }, body: { items: { item }, totalCount: 2 } },
          })
        : everyone(url),
    );
    const found = (await (await get("?q=회의", { VISITKOREA_KEY: "key" })).json()) as PhotoPage;
    expect(found.items.map((photo) => photo.id)).toEqual([
      "195893",
      "2014422",
      "2.jpg",
      "1.jpg",
      "77",
    ]);
  });

  it("어느 나라 사람인지를 찾는 말은 Pixabay에도 영어로 묻는다", async () => {
    const fake = upstream(everyone);
    await get("?q=동양인%20여성&lang=ko");
    const params = asked(fake, "pixabay.com").searchParams;
    expect([params.get("q"), params.get("lang")]).toEqual(["asian woman", "en"]);
    const found = (await (await get("?q=동양인%20여성&lang=ko")).json()) as PhotoPage;
    expect(found.items.map((item) => item.source)).toEqual(["pexels", "pixabay", "wikimedia"]);
  });

  it("찾은 것이 있는 답만 브라우저에 담아 두게 한다", async () => {
    upstream(everyone);
    expect((await get("?q=a")).headers.get("Cache-Control")).toBe("private, max-age=600");
    upstream(() => Response.json(none));
    expect((await get("?q=b")).headers.get("Cache-Control")).toBe("no-store");
  });

  it("저작권이 있는 것은 뺀다", async () => {
    const kept = structuredClone(free);
    kept.imageinfo[0].extmetadata.LicenseShortName.value = "CC BY-SA 4.0";
    upstream((url) =>
      url.hostname === "commons.wikimedia.org"
        ? Response.json({ query: { pages: [kept, { ...free, pageid: 78 }] } })
        : everyone(url),
    );
    const wide = (await (await get("?")).json()) as PhotoPage;
    expect(wide.items.map((item) => item.id)).toEqual(["195893", "2014422", "78"]);
  });

  it("고른 제공처에만 묻고, 고를 수 있는 제공처를 알려 준다", async () => {
    const fake = upstream(everyone);
    const answer = (await (await get("?source=pixabay&q=a")).json()) as PhotoPage;
    expect(fake.mock.calls.every(([url]) => new URL(String(url)).hostname === "pixabay.com")).toBe(
      true,
    );
    expect(answer.sources).toEqual(["pixabay"]);
    expect(answer.offered).toContain("pixabay");
    expect(answer.offered).toContain("wikimedia");
    expect(answer.offered).not.toContain("ambientcg");
  });

  it("화면이 옮겨 준 영어를 쓰고, 쉼표는 띄어쓰기로 읽는다", async () => {
    const fake = upstream(everyone);
    await get(`?q=${encodeURIComponent("지친, 회사원")}&en=tired+office+worker`);
    expect(asked(fake, "pixabay.com").searchParams.get("q")).toBe("tired office worker");
    expect(asked(fake, "commons.wikimedia.org").searchParams.get("gsrsearch")).toContain(
      "tired office worker",
    );
  });

  it("틀린 조건은 기본값으로 읽는다", async () => {
    const fake = upstream(everyone);
    await get("?kind=x&source=y&page=-3&lang=!");
    const params = asked(fake, "pixabay.com").searchParams;
    expect(params.get("image_type")).toBe("photo");
    expect(params.get("page")).toBe("1");
    expect(params.get("lang")).toBe("en");
  });

  it("너무 잦으면 제공처에 묻지 않고 막는다", async () => {
    const fake = upstream(() => Response.json({}));
    const response = await get("", { PHOTO_LIMIT: { limit: async () => ({ success: false }) } });
    expect(response.status).toBe(429);
    expect(fake).not.toHaveBeenCalled();
  });
});

describe("R2에 두는 Unsplash 목록", () => {
  const day = 24 * 60 * 60 * 1000;
  const picture = {
    id: "u1",
    width: 3000,
    height: 2000,
    description: null,
    alt_description: "meeting",
    urls: { small: "https://images.unsplash.com/photo-1?ixid=a&w=400" },
    links: { html: "https://unsplash.com/photos/u1" },
    user: { name: "Ann", links: { html: "https://unsplash.com/@ann" } },
  };
  function setting() {
    const kept = new Map<string, { text: string; uploaded: Date }>();
    const THUMBS = {
      get: async (name: string) => {
        const list = kept.get(name);
        return list ? { uploaded: list.uploaded, json: async () => JSON.parse(list.text) } : null;
      },
      put: async (name: string, text: string) =>
        void kept.set(name, { text, uploaded: new Date() }),
    } as unknown as R2Bucket;
    const find = async (query: string) => {
      const response = await get(`?source=unsplash&${query}`, { UNSPLASH_KEY: "key", THUMBS });
      return { status: response.status, page: (await response.json()) as PhotoPage };
    };
    return { kept, find };
  }
  const answering = (results: unknown[]) =>
    upstream(() => Response.json({ total_pages: 9, results }));

  it("한 번 찾은 목록은 다시 묻지 않고, 뜻이 같은 말도 같이 쓴다. 이름에 검색어가 없다", async () => {
    const { kept, find } = setting();
    const fake = answering([picture]);
    const first = await find("q=회의&lang=ko&en=meeting");
    expect(first.page.items[0].thumb).toBe(picture.urls.small);
    expect((await find("q=meeting&lang=en&en=meeting")).page).toEqual(first.page);
    expect(fake).toHaveBeenCalledTimes(1);
    await find("q=meeting&lang=en&en=meeting&page=2");
    expect(fake).toHaveBeenCalledTimes(2);
    expect([...kept.keys()].join()).not.toMatch(/meeting|회의/);
  });

  it("30일이 지나면 새로 받고, 받지 못하면 오래된 목록을 보인다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { kept, find } = setting();
    answering([picture]);
    await find("q=meeting");
    for (const list of kept.values()) list.uploaded = new Date(Date.now() - 31 * day);
    const blocked = upstream(() => new Response("", { status: 403 }));
    expect((await find("q=meeting")).page.items).toHaveLength(1);
    expect(blocked).toHaveBeenCalledTimes(1);
    expect((await find("q=other")).status).not.toBe(200);
    const fresh = answering([{ ...picture, id: "u2" }]);
    expect((await find("q=meeting")).page.items[0].id).toBe("u2");
    await find("q=meeting");
    expect(fresh).toHaveBeenCalledTimes(1);
  });

  it("답에 적힌 한도로 멀리 앞서 받아도 되는지 알린다", async () => {
    for (const [limit, roomy] of [
      ["50", false],
      ["1000", true],
    ] as const) {
      upstream(() =>
        Response.json(
          { total_pages: 9, results: [picture] },
          { headers: { "X-Ratelimit-Limit": limit } },
        ),
      );
      expect((await setting().find("q=meeting")).page.roomy).toBe(roomy);
    }
  });

  it("찾은 것이 없는 답은 두지 않는다", async () => {
    const { kept, find } = setting();
    answering([]);
    await find("q=meeting");
    expect(kept.size).toBe(0);
  });
});

describe("GET /api/photos/thumb/:source/:id", () => {
  const store = () => {
    const kept = new Map<string, ArrayBuffer>();
    return {
      get: async (key: string) =>
        kept.has(key) ? { body: kept.get(key), httpMetadata: { contentType: "image/jpeg" } } : null,
      put: async (key: string, bytes: ArrayBuffer) => void kept.set(key, bytes),
    } as unknown as R2Bucket;
  };
  /** 찾을 때마다 그림 주소를 바꾸는 Pixabay. */
  const changing = (image: () => Response) => {
    let time = 0;
    return upstream((url) => {
      if (url.pathname.startsWith("/get/")) return image();
      if (url.hostname !== "pixabay.com") return everyone(url);
      const webformatURL = `https://pixabay.com/get/g${++time}_640.jpg`;
      return Response.json({ totalHits: 1, hits: [{ ...hit, webformatURL }] });
    });
  };
  const thumbOf = async () => {
    const found = (await (await get("?q=a")).json()) as PhotoPage;
    return found.items[0].thumb.replace("/api/photos", "");
  };
  const images = (fake: ReturnType<typeof upstream>) =>
    fake.mock.calls.map(([url]) => String(url)).filter((url) => url.includes("/get/"));

  it("한 번 받은 것은 제공처가 주소를 바꿔도 다시 묻지 않는다", async () => {
    const jpeg = { headers: { "Content-Type": "image/jpeg" } };
    const fake = changing(() => new Response("jpeg", jpeg));
    const THUMBS = store();
    const [first, second] = [await thumbOf(), await thumbOf()];
    expect(first).toMatch(/^\/thumb\/pixabay\/195893\?/);
    expect(second).not.toBe(first);
    for (const thumb of [first, second]) {
      const response = await get(thumb, { THUMBS });
      expect(await response.text()).toBe("jpeg");
      expect(response.headers.get("Content-Type")).toBe("image/jpeg");
      expect(response.headers.get("Cache-Control")).toBe("private, max-age=31536000");
    }
    expect(images(fake)).toEqual(["https://pixabay.com/get/g1_340.jpg"]);
  });

  it("제공처가 막으면 원래 주소로 보내고, 무늬가 만들지 않은 주소는 받지 않는다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fake = changing(() => new Response("", { status: 429 }));
    const THUMBS = store();
    const thumb = await thumbOf();
    const blocked = await get(thumb, { THUMBS });
    expect([blocked.status, blocked.headers.get("Location")]).toEqual([
      302,
      "https://pixabay.com/get/g1_340.jpg",
    ]);
    for (const other of [
      thumb.replace("195893", "195894"),
      thumb.replace("g1_340", "g2_340"),
      thumb.replace(/&sign=.*/, ""),
    ])
      expect((await get(other, { THUMBS })).status).toBe(404);
    expect(images(fake)).toHaveLength(1);
  });
});

describe("GET /api/photos/:source/:id", () => {
  it("번호로 큰 파일을 찾아 그대로 준다", async () => {
    const fake = upstream((url) =>
      url.pathname === "/api/"
        ? Response.json({ totalHits: 1, hits: [hit] })
        : new Response("jpeg", { headers: { "Content-Type": "image/jpeg" } }),
    );
    const response = await get("/pixabay/195893");
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(await response.text()).toBe("jpeg");
    expect(String(fake.mock.calls[1][0])).toBe(hit.largeImageURL);
  });

  it("한국관광공사 사진은 번호로 주소를 만들고 image/jpg를 바로잡는다", async () => {
    const fake = upstream(() => new Response("jpeg", { headers: { "Content-Type": "image/jpg" } }));
    const response = await get("/visitkorea/4139698.jpg", { VISITKOREA_KEY: "key" });
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(String(fake.mock.calls[0][0])).toBe(
      "https://tong.visitkorea.or.kr/cms2/website/98/4139698.jpg",
    );
    expect((await get("/visitkorea/abc", { VISITKOREA_KEY: "key" })).status).toBe(404);
  });

  it("Unsplash는 한 번만 물어 알리고, 그곳의 그림 주소로 보낸다", async () => {
    const fake = upstream(() =>
      Response.json({ url: "https://images.unsplash.com/photo-1?ixlib=rb&q=85&fm=jpg" }),
    );
    const locationOf = async (path: string) => {
      const response = await get(path, { UNSPLASH_KEY: "key" });
      expect(response.status).toBe(302);
      return new URL(response.headers.get("Location")!);
    };
    const file = await locationOf("/unsplash/-Ab_1?ixid=M3w-a");
    expect(file.origin + file.pathname).toBe("https://images.unsplash.com/photo-1");
    expect(Object.fromEntries(file.searchParams)).toMatchObject({ ixid: "M3w-a", w: "1080" });
    expect((await locationOf("/unsplash/-Ab_1?ixid=a%26b")).searchParams.has("ixid")).toBe(false);
    expect(fake.mock.calls.map(([url]) => String(url))).toEqual([
      "https://api.unsplash.com/photos/-Ab_1/download?ixid=M3w-a",
      "https://api.unsplash.com/photos/-Ab_1/download",
    ]);
  });

  it("없는 제공처나 번호가 아닌 주소는 받지 않는다", async () => {
    const fake = upstream(() => Response.json({}));
    expect((await get("/other/1")).status).toBe(404);
    expect((await get("/pixabay/https%3A%2F%2Fevil.example")).status).toBe(404);
    expect((await get("/pixabay/1", {}, "POST")).status).toBe(405);
    expect(fake).not.toHaveBeenCalled();
  });

  it("내려간 사진은 404, 그림이 아닌 답은 502다", async () => {
    upstream(() => Response.json({ totalHits: 0, hits: [] }));
    expect((await get("/pixabay/1")).status).toBe(404);
    upstream((url) =>
      url.pathname === "/api/"
        ? Response.json({ totalHits: 1, hits: [hit] })
        : new Response("<html>", { headers: { "Content-Type": "text/html" } }),
    );
    expect((await get("/pixabay/1")).status).toBe(502);
  });
});
