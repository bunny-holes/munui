// MCP 서버(`/mcp`). Claude 같은 AI 앱이 주소 하나로 붙어 무늬의 아이콘과 사진을 찾아 쓴다. 가입과 열쇠가 없고, 읽기만 하며, 요청
// 사이에 아무것도 기억하지 않는다. 설명과 답은 모델이 읽는 글이라 영어로 쓴다.
import { createMcpHandler, McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { toStandardJsonSchema } from "@valibot/to-json-schema";
import { Hono } from "hono";
import * as v from "valibot";
import { splitKey } from "../src/lib/entities/icon-set/lib/search.util.js";
import { iconSets } from "../src/lib/entities/icon-set/lib/registry.util.js";
import { photoKey, photoKinds, photoSourceInfo } from "../src/lib/entities/photo/lib/photo.util.js";
import { readingOf } from "../src/lib/shared/meaning/lib/meaning.util.js";
import { slowDown, type App } from "./api.js";
import { drawIcon, iconStyle, searchIcons, setOf, toPng, type IconStyle } from "./icons.js";
import { findPhotos } from "./photos.js";

const instructions = `munui finds icons (81,000+ from ${iconSets.length} open-license sets) and free stock photos for slides, documents and web pages.
Workflow: call search_icons with one short concept per slide or bullet (English, Korean or Japanese), choose ids, then call get_icons for the drawings.
Keep one icon set and one color across a deck so the icons look alike. Use png for tools that cannot place SVG (python-pptx, Google Slides), svg elsewhere.
Icons need no attribution. Company logos are trademarks. For photos, put the credit on the slide when a photo has one.`;

const query = v.pipe(v.string(), v.minLength(1), v.maxLength(100));
const color = v.pipe(v.string(), v.regex(/^#[0-9a-fA-F]{6}$/));

const searchIconsInput = v.object({
  queries: v.pipe(
    v.array(query),
    v.minLength(1),
    v.maxLength(12),
    v.description(
      'One short concept each, such as "cost reduction", "teamwork", "비용 절감". Send all the slides\' concepts in one call.',
    ),
  ),
  set: v.optional(
    v.pipe(
      v.string(),
      v.description(
        'Icon set id from list_icon_sets, or "all". Default "material-symbols"; when nothing matches there, all sets are searched.',
      ),
    ),
    "material-symbols",
  ),
  limit: v.optional(
    v.pipe(
      v.number(),
      v.integer(),
      v.minValue(1),
      v.maxValue(20),
      v.description("Icons per query."),
    ),
    6,
  ),
});

const getIconsInput = v.object({
  ids: v.pipe(
    v.array(v.pipe(v.string(), v.maxLength(160))),
    v.minLength(1),
    v.maxLength(12),
    v.description('Icon ids from search_icons, such as "material-symbols/savings".'),
  ),
  format: v.optional(
    v.pipe(
      v.picklist(["svg", "png"]),
      v.description(
        "svg returns the markup; png returns the image itself (transparent background).",
      ),
    ),
    "svg",
  ),
  color: v.optional(
    v.pipe(color, v.description("Icon color. Logos and flags keep their own colors.")),
    "#1f1f1f",
  ),
  background: v.optional(
    v.pipe(
      v.picklist(["none", "square", "rounded", "circle"]),
      v.description("Shape behind the icon."),
    ),
    "none",
  ),
  background_color: v.optional(color, "#ffffff"),
  size: v.optional(
    v.pipe(v.number(), v.minValue(8), v.maxValue(512), v.description("Longer side in points.")),
    48,
  ),
  style: v.optional(
    v.pipe(
      v.string(),
      v.description('Variant of the set, such as "rounded" or "filled" (see list_icon_sets).'),
    ),
  ),
  weight: v.optional(
    v.pipe(v.number(), v.description("Stroke weight 100-700, material-symbols only.")),
  ),
});

const listSetsInput = v.object({
  look: v.optional(
    v.pipe(
      v.picklist(["line", "fill", "duotone", "color", "brand"]),
      v.description("Only sets with this look. brand means company logos."),
    ),
  ),
});

const searchPhotosInput = v.object({
  query: v.pipe(
    query,
    v.description('What the photo shows, such as "team meeting" or "서울 야경".'),
  ),
  kind: v.optional(v.picklist(photoKinds), "photo"),
  limit: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(20)), 8),
});

/** 도구마다의 입력. 요청마다 옮기지 않게 Worker가 뜰 때 한 번 JSON Schema로 옮긴다. */
const inputs = {
  searchIcons: toStandardJsonSchema(searchIconsInput),
  getIcons: toStandardJsonSchema(getIconsInput),
  listSets: toStandardJsonSchema(listSetsInput),
  searchPhotos: toStandardJsonSchema(searchPhotosInput),
};

/** 아이콘 그림의 주소. 기본값은 빼서 짧게 한다. */
function iconUrl(origin: string, id: string, type: "svg" | "png", style: IconStyle): string {
  const url = new URL(`/api/icons/${id}.${type}`, origin);
  const plain = v.parse(iconStyle, {});
  for (const [key, value] of Object.entries(style))
    if (value !== undefined && value !== plain[key as keyof IconStyle])
      url.searchParams.set(key, String(value).replace("#", ""));
  return url.href;
}

const base64 = (bytes: Uint8Array): string => {
  let text = "";
  for (let at = 0; at < bytes.length; at += 8192)
    text += String.fromCharCode(...bytes.subarray(at, at + 8192));
  return btoa(text);
};
const say = (text: string): CallToolResult["content"][number] => ({ type: "text", text });
const readOnly = { readOnlyHint: true, openWorldHint: true, idempotentHint: true };

function serverFor(env: App["Bindings"], origin: string): McpServer {
  const server = new McpServer(
    {
      name: "munui",
      title: "munui",
      version: "1.0.0",
      websiteUrl: `${origin}/connect`,
      icons: [{ src: `${origin}/icons/icon-128.png`, mimeType: "image/png", sizes: ["128x128"] }],
    },
    { instructions },
  );

  server.registerTool(
    "search_icons",
    {
      title: "Search icons",
      description:
        "Find icons by meaning. Returns icon ids per query, best match first. Follow with get_icons.",
      inputSchema: inputs.searchIcons,
      annotations: readOnly,
    },
    async ({ queries, set, limit }) => {
      if (set !== "all" && !setOf(set))
        return {
          isError: true,
          content: [say(`No icon set "${set}". Call list_icon_sets for the ids.`)],
        };
      const results = await Promise.all(
        queries.map(async (text) => {
          const own = set === "all" ? [] : await searchIcons(env.ASSETS, text, set, limit);
          const hits = own.length > 0 ? own : await searchIcons(env.ASSETS, text, null, limit);
          return { query: text, icons: hits.map((hit) => hit.key) };
        }),
      );
      return {
        content: [
          say(
            results
              .map(({ query: text, icons }) => `${text}: ${icons.join(", ") || "(no match)"}`)
              .join("\n"),
          ),
        ],
      };
    },
  );

  server.registerTool(
    "get_icons",
    {
      title: "Get icon drawings",
      description:
        "Get finished icons by id in one color and style, as SVG markup or PNG images, with a permanent URL for each.",
      inputSchema: inputs.getIcons,
      annotations: readOnly,
    },
    async ({ ids, format, ...wanted }) => {
      const style = v.parse(iconStyle, wanted);
      const drawn = await Promise.all(
        ids.map(async (id) => {
          const icon = splitKey(id);
          const svg = icon && (await drawIcon(env.ASSETS, icon.setId, icon.name, style));
          return { id, svg };
        }),
      );
      const content: CallToolResult["content"] = [];
      for (const { id, svg } of drawn) {
        if (!svg) {
          content.push(say(`${id}: not found. Use an id from search_icons.`));
          continue;
        }
        const url = iconUrl(origin, id, format, style);
        content.push(say(format === "svg" ? `${id}\n${url}\n${svg}` : `${id}\n${url}`));
        if (format === "png")
          content.push({
            type: "image",
            mimeType: "image/png",
            data: base64(await toPng(svg, 256)),
          });
      }
      return { content, isError: drawn.every(({ svg }) => !svg) };
    },
  );

  server.registerTool(
    "list_icon_sets",
    {
      title: "List icon sets",
      description: "List the icon sets with their looks, style variants and licenses.",
      inputSchema: inputs.listSets,
      annotations: { ...readOnly, openWorldHint: false },
    },
    ({ look }) => ({
      content: [
        say(
          iconSets
            .filter((set) => !look || set.looks.some((entry) => entry.look === look))
            .map((set) => {
              const styles = set.options.flatMap((option) =>
                option.key === "style" && option.kind === "choice"
                  ? option.choices.map((choice) => choice.value)
                  : [],
              );
              return [
                `${set.id}: ${set.title}`,
                [...new Set(set.looks.map((entry) => entry.look))].join("/"),
                styles.length > 0 ? `styles ${styles.join("|")}` : "",
                set.license.name,
              ]
                .filter(Boolean)
                .join("; ");
            })
            .join("\n"),
        ),
      ],
    }),
  );

  server.registerTool(
    "search_photos",
    {
      title: "Search stock photos",
      description:
        "Find free stock photos, illustrations or textures. Returns a preview URL, a full-size download URL, the author and the source page of each.",
      inputSchema: inputs.searchPhotos,
      annotations: readOnly,
    },
    async ({ query: text, kind, limit }) => {
      const lang = readingOf(text, "en");
      // Unsplash는 모두가 함께 쓰는 요청 수가 적어 작업창에만 쓴다.
      const { items } = await findPhotos(env, origin, { q: text, kind, lang }, ["unsplash"]);
      return {
        content: [
          say(
            items
              .slice(0, limit)
              .map((photo) =>
                [
                  `${photo.title || "Untitled"} (${photo.author}, ${photoSourceInfo[photo.source].name})`,
                  photo.width > 0 ? `original: ${photo.width}x${photo.height}` : "",
                  `preview: ${new URL(photo.thumb, origin).href}`,
                  `download: ${new URL(`/api/photos/${photoKey(photo)}`, origin).href}`,
                  `page: ${photo.pageUrl}`,
                  photo.credit ? `credit (required): ${photo.credit}` : "",
                ]
                  .filter(Boolean)
                  .join("\n"),
              )
              .join("\n\n") || "No photos match. Try a shorter or more common phrase.",
          ),
        ],
      };
    },
  );
  return server;
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
};

/** 읽기만 하고 가입이 없는 공개 서버라 어느 사이트의 앱이든 부를 수 있다. */
export const mcp = new Hono<App>()
  .options("/", () => new Response(null, { status: 204, headers: cors }))
  // 사람이 브라우저로 열면 연결하는 법을 보인다.
  .get("/", async (c, next) => {
    if (c.req.header("Accept")?.includes("text/html")) return c.redirect("/connect");
    await next();
  })
  .all("/", async (c) => {
    await slowDown(c, c.env.MCP_LIMIT, "photo_too_often");
    const { origin } = new URL(c.req.url);
    const handler = createMcpHandler(() => serverFor(c.env, origin));
    const answer = await handler.fetch(c.req.raw);
    const headers = new Headers(answer.headers);
    for (const [name, value] of Object.entries(cors)) headers.set(name, value);
    return new Response(answer.body, { status: answer.status, headers });
  });
