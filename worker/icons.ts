// 아이콘 찾기와 그리기. MCP(`/mcp`)와 그림 주소(`/api/icons/<세트>/<이름>.svg|png`)가 같이 쓴다.
import { Hono } from "hono";
import * as v from "valibot";
import { composeSvg } from "../src/lib/entities/icon-set/lib/compose.util.js";
import {
  findIcons,
  findShardOf,
  type FindShard,
  type Hit,
  type Posting,
} from "../src/lib/entities/icon-set/lib/find.util.js";
import {
  iconifySpecs,
  shardOf,
  variantSuffix,
} from "../src/lib/entities/icon-set/lib/iconify.util.js";
import { movedIcon } from "../src/lib/entities/icon-set/lib/flags.util.js";
import { defaultValues, iconSets } from "../src/lib/entities/icon-set/lib/registry.util.js";
import type {
  IconCatalog,
  IconSetDefinition,
  OptionValues,
} from "../src/lib/entities/icon-set/model/types.js";
import { toEnglish } from "../src/lib/shared/meaning/lib/meaning.util.js";
import { only, refuse, slowDown, type App } from "./api.js";
import { meanings, spokenIn } from "./meanings.js";

/** 정적 파일의 JSON을 읽는다. 최근 것 몇 개는 다시 읽지 않게 남겨 둔다. */
const kept = new Map<string, unknown>();
const keptLimit = 48;
async function asset<T>(assets: Fetcher, path: string): Promise<T | null> {
  if (kept.has(path)) return kept.get(path) as T;
  const response = await assets.fetch(new Request(`https://assets.local/sets/${path}`));
  if (!response.ok) return null;
  const data = await response.json<T>();
  const oldest = kept.keys().next().value;
  if (kept.size >= keptLimit && oldest !== undefined) kept.delete(oldest);
  kept.set(path, data);
  return data;
}

export const setOf = (id: string): IconSetDefinition | undefined =>
  iconSets.find((set) => set.id === id);

/** 말 하나로 아이콘을 찾는다. 한국어와 일본어는 뜻을 영어로도 옮겨 찾는다. */
export function searchIcons(
  assets: Fetcher,
  query: string,
  set: string | null,
  limit: number,
): Promise<Hit[]> {
  const meaning = meanings[spokenIn(query)];
  const english = meaning ? toEnglish(query, meaning) : query.trim().toLowerCase();
  return findIcons(query, { english, set, limit }, async (words) => {
    const shards = new Map(
      await Promise.all(
        [...new Set(words.map(findShardOf))].map(
          async (at) => [at, await asset<FindShard>(assets, `find/${at}.json`)] as const,
        ),
      ),
    );
    return new Map<string, Posting[]>(
      words.map((word) => {
        const shard = shards.get(findShardOf(word));
        return [word, shard && Object.hasOwn(shard, word) ? shard[word] : []];
      }),
    );
  });
}

type Drawings = Pick<IconCatalog, "bodies" | "size" | "sizes">;

/** 세트가 주는 그대로의 SVG. 없는 아이콘이면 null. */
async function rawSvg(
  assets: Fetcher,
  set: IconSetDefinition,
  name: string,
  values: OptionValues,
): Promise<string | null> {
  const spec = iconifySpecs.find((candidate) => candidate.prefix === set.id);
  if (!spec) {
    const url = set.svgUrl(name, values);
    // 국기는 우리 정적 파일이고, Material Symbols는 Google이 내준다.
    const response = url.startsWith("https:")
      ? await fetch(url)
      : await assets.fetch(new Request(`https://assets.local/${url}`));
    return response.ok ? response.text() : null;
  }
  const shard = await asset<Drawings>(assets, `shards/${set.id}/${shardOf(name)}.json`);
  // 그 스타일 그림이 없으면 기본 스타일로 그린다.
  const full = [variantSuffix(spec, values), variantSuffix(spec, {})]
    .map((suffix) => `${name}${suffix}`)
    .find((candidate) => shard?.bodies && Object.hasOwn(shard.bodies, candidate));
  if (!shard?.bodies || full === undefined) return null;
  const [width, height] = shard.sizes?.[full] ?? shard.size ?? [24, 24];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${shard.bodies[full]}</svg>`;
}

const hex = v.pipe(
  v.string(),
  v.regex(/^#?[0-9a-f]{6}$/i),
  v.transform((color) => `#${color.replace("#", "").toLowerCase()}`),
);

/** 그림의 모양. 틀린 값은 기본값으로 읽는다. */
export const iconStyle = v.object({
  color: v.fallback(v.optional(hex, "1f1f1f"), "#1f1f1f"),
  background: v.fallback(
    v.optional(v.picklist(["none", "square", "rounded", "circle"]), "none"),
    "none",
  ),
  background_color: v.fallback(v.optional(hex, "ffffff"), "#ffffff"),
  size: v.fallback(
    v.optional(v.pipe(v.unknown(), v.toNumber(), v.minValue(8), v.maxValue(2048)), 48),
    48,
  ),
  style: v.fallback(v.optional(v.string()), undefined),
  weight: v.fallback(v.optional(v.pipe(v.unknown(), v.toNumber())), undefined),
  fill: v.fallback(
    v.optional(
      v.pipe(
        v.unknown(),
        v.transform((fill) => fill === true || fill === "true"),
      ),
    ),
    undefined,
  ),
});
export type IconStyle = v.InferOutput<typeof iconStyle>;

/** 색과 배경까지 입힌 SVG. 없는 아이콘이면 null. */
export async function drawIcon(
  assets: Fetcher,
  setId: string,
  name: string,
  style: IconStyle,
): Promise<string | null> {
  // 예전에 나눠 준 국기 주소도 통하게 한다.
  const moved = movedIcon({ setId, name, values: style.style ? { style: style.style } : {} });
  const set = setOf(moved.setId);
  if (!set || !/^[\w-]{1,120}$/.test(name)) return null;
  const values: OptionValues = { ...defaultValues(set), ...moved.values };
  for (const key of ["style", "weight", "fill"] as const) {
    const value = moved.setId === setId ? style[key] : undefined;
    if (value !== undefined && set.options.some((option) => option.key === key))
      values[key] = value;
  }
  const raw = await rawSvg(assets, set, moved.name, values);
  return (
    raw &&
    composeSvg(raw, {
      color: style.color,
      background: style.background,
      backgroundColor: style.background_color,
      size: style.size,
    })
  );
}

let ready: Promise<typeof import("@resvg/resvg-wasm")> | undefined;
/** PNG를 그리는 도구. 처음 부를 때 한 번 준비한다. */
async function painter() {
  ready ??= (async () => {
    const [resvg, { default: wasm }] = await Promise.all([
      import("@resvg/resvg-wasm"),
      import("@resvg/resvg-wasm/index_bg.wasm"),
    ]);
    await resvg.initWasm(wasm);
    return resvg;
  })();
  ready.catch(() => (ready = undefined));
  return ready;
}

/** SVG를 바탕이 투명한 PNG로. `long`은 긴 변의 픽셀 수다. */
export async function toPng(svg: string, long: number): Promise<Uint8Array<ArrayBuffer>> {
  const { Resvg } = await painter();
  const wide = Number(/\swidth="([\d.]+)"/.exec(svg)?.[1]);
  const tall = Number(/\sheight="([\d.]+)"/.exec(svg)?.[1]);
  const drawing = new Resvg(svg, {
    fitTo: { mode: wide >= tall ? "width" : "height", value: long },
    font: { loadSystemFonts: false },
  });
  const image = drawing.render();
  const png = Uint8Array.from(image.asPng());
  image.free();
  drawing.free();
  return png;
}

const year = 365 * 24 * 60 * 60;

/** 아이콘 하나의 그림. 주소만 알면 누구나 받아 쓰게 다른 사이트에도 열어 둔다. */
export const icons = new Hono<App>()
  .get("/:set/:file", async (c) => {
    const { set, file } = c.req.param();
    const [, name, type] = /^(.+)\.(svg|png)$/.exec(file) ?? [];
    if (!name) throw refuse(404, "not_found");
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    const hit = await cache?.match(c.req.url);
    if (hit) return hit;
    await slowDown(c, c.env.MCP_LIMIT, "photo_too_often");
    const style = v.parse(iconStyle, c.req.query());
    const svg = await drawIcon(c.env.ASSETS, set, name, style);
    if (!svg) throw refuse(404, "not_found");
    const made = new Response(
      // 작은 크기를 청해도 화면에서 흐리지 않게 네 배로 그린다.
      type === "png" ? await toPng(svg, Math.min(style.size * 4, 1024)) : svg,
      {
        headers: {
          "Content-Type": type === "png" ? "image/png" : "image/svg+xml; charset=utf-8",
          "Cache-Control": `public, max-age=${year}`,
          "Access-Control-Allow-Origin": "*",
          // SVG를 주소로 바로 열어도 안의 것이 돌지 않게 한다.
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
        },
      },
    );
    await cache?.put(c.req.url, made.clone());
    return made;
  })
  .all("/:set/:file", only("GET"));
