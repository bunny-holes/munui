// README 머리의 세트 견본 그림(`docs/readme/sets.light.svg`, `sets.dark.svg`)을 만든다. `vp run readme-art`로 돈다.
// 세트마다 같은 뜻의 견본 여섯(`static/sets/samples.json`)을 먹톤의 격자에 그린다. Iconify 세트는 목록에 실린 그림을,
// Material Symbols는 Google이 내주는 SVG를 쓴다. `vp run sets` 뒤에 돌린다. 작업창의 그림(사용 장면)은
// `src/routes/readme-art.svelte.spec.ts`가 소개 페이지 그림에서 뽑는다.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { iconSets } from "../src/lib/entities/icon-set/index.js";

/** 그림에 싣는 세트. 선·면·컬러·로고·국기가 고루 보이게 고른다. */
export const shownSets = [
  "material-symbols",
  "tabler",
  "ph",
  "lucide",
  "heroicons",
  "mdi",
  "fluent-color",
  "fluent-emoji-flat",
  "logos",
  "circle-flags",
] as const;

/** 먹 테마의 surface 농담(라이트, 다크). */
const tones = {
  light: { ink: "#101010", paper: "#fafafa", line: "#d1d1d1", muted: "#424242" },
  dark: { ink: "#fafafa", paper: "#101010", line: "#424242", muted: "#b1b1b1" },
} as const;
export type Scheme = keyof typeof tones;

/** 견본 하나: viewBox와 그 안의 그림. */
export interface Glyph {
  viewBox: string;
  body: string;
}
/** 한 줄: 세트 이름, 아이콘 수, 견본 여섯. */
export interface SetRow {
  title: string;
  count: number;
  glyphs: Glyph[];
}

const columns = 2;
const width = 880;
const head = 44;
const rowHeight = 56;
const cell = 40;
const labelWidth = 176;

/** 57000 → "5만 7천". */
export function koreanCount(n: number): string {
  const man = Math.floor(n / 10000);
  const cheon = Math.floor((n % 10000) / 1000);
  return [man ? `${man}만` : "", cheon ? `${cheon}천` : ""].filter(Boolean).join(" ");
}

/** 그림 안의 id와 그 참조에 앞붙임을 단다. 여러 그림이 같은 id(국기의 원 마스크 같은 것)를 써도 겹치지 않는다. */
export function scopeIds(body: string, prefix: string): string {
  return body
    .replace(/\bid="([^"]+)"/g, `id="${prefix}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`);
}

function escape(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** 줄들을 두 단 격자로 그린 SVG. 홑색 그림은 먹색(currentColor)으로, 컬러 그림은 제 색으로 그린다. */
export function setsArt(
  rows: readonly SetRow[],
  scheme: Scheme,
  total: { sets: number; icons: number },
): string {
  const tone = tones[scheme];
  const perColumn = Math.ceil(rows.length / columns);
  const height = head + perColumn * rowHeight;
  const columnWidth = width / columns;
  const parts: string[] = [];
  parts.push(`<rect width="${width}" height="${height}" fill="${tone.paper}"/>`);
  parts.push(
    `<text x="20" y="27" font-size="13" font-weight="700" fill="${tone.ink}">${total.sets} sets · ${total.icons.toLocaleString("en-US")}+ icons</text>`,
    `<text x="${width - 20}" y="27" font-size="12" text-anchor="end" fill="${tone.muted}">세트 ${total.sets}개 · 아이콘 ${koreanCount(total.icons)}여 개</text>`,
  );
  // 가로선: 머리 아래와 줄마다. 세로선: 두 단 사이와 견본 칸 사이.
  const lines: string[] = [`M0 ${head}.5H${width}`];
  for (let row = 1; row < perColumn; row++) lines.push(`M0 ${head + row * rowHeight}.5H${width}`);
  lines.push(`M${columnWidth}.5 ${head}V${height}`);
  for (let column = 0; column < columns; column++) {
    const left = column * columnWidth + labelWidth;
    lines.push(`M${left}.5 ${head}V${height}`);
  }
  parts.push(`<path d="${lines.join("")}" stroke="${tone.line}" fill="none"/>`);

  rows.forEach((row, index) => {
    const column = Math.floor(index / perColumn);
    const x = column * columnWidth;
    const y = head + (index % perColumn) * rowHeight;
    // "Fluent UI Color (컬러 아이콘)"처럼 괄호 속 설명은 아랫줄의 아이콘 수 옆으로 내린다.
    const [, name, note] = /^(.*?)(?: \((.*)\))?$/.exec(row.title)!;
    const count = row.count.toLocaleString("en-US");
    parts.push(
      `<text x="${x + 20}" y="${y + 25}" font-size="13" font-weight="600" fill="${tone.ink}">${escape(name)}</text>`,
      `<text x="${x + 20}" y="${y + 42}" font-size="11" fill="${tone.muted}">${escape(note ? `${count} · ${note}` : count)}</text>`,
    );
    row.glyphs.forEach((glyph, slot) => {
      const gx = x + labelWidth + 12 + slot * cell + (cell - 24) / 2;
      const gy = y + (rowHeight - 24) / 2;
      parts.push(
        `<svg x="${gx}" y="${gy}" width="24" height="24" viewBox="${glyph.viewBox}" color="${tone.ink}" fill="${tone.ink}">${scopeIds(glyph.body, `g${index}-${slot}-`)}</svg>`,
      );
    });
  });
  parts.push(
    `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="${tone.ink}"/>`,
  );
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif">`,
    ...parts,
    "</svg>",
    "",
  ].join("\n");
}

/** 목록에서 이름의 그림을 찾는다. 갈래가 붙은 이름(`home-24-regular`)이면 24px, regular, 짧은 것을 먼저 고른다. */
export function findBody(bodies: Record<string, string>, name: string): string | undefined {
  if (bodies[name] !== undefined) return name;
  const score = (key: string) =>
    (key.includes("24") ? 0 : 10) + (key.includes("filled") ? 5 : 0) + key.length / 100;
  return Object.keys(bodies)
    .filter((key) => key.startsWith(`${name}-`))
    .sort((a, b) => score(a) - score(b))[0];
}

interface Catalog {
  bodies?: Record<string, string>;
  size?: [number, number];
  sizes?: Record<string, [number, number]>;
}

async function glyphsOf(setId: string, names: readonly string[]): Promise<Glyph[]> {
  if (setId === "material-symbols") {
    const base = "https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined";
    return Promise.all(
      names.map(async (name) => {
        const svg = await (await fetch(`${base}/${name}/default/48px.svg`)).text();
        return { viewBox: "0 -960 960 960", body: svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, "") };
      }),
    );
  }
  const catalog = JSON.parse(
    await readFile(join("static/sets", `${setId}.json`), "utf8"),
  ) as Catalog;
  return names.flatMap((name) => {
    const key = catalog.bodies && findBody(catalog.bodies, name);
    if (!key || !catalog.bodies) return [];
    const [w, h] = catalog.sizes?.[key] ?? catalog.size ?? [24, 24];
    return [{ viewBox: `0 0 ${w} ${h}`, body: catalog.bodies[key] }];
  });
}

if (import.meta.main) {
  const samples = JSON.parse(await readFile("static/sets/samples.json", "utf8")) as Record<
    string,
    { count: number; names: string[] }
  >;
  const rows: SetRow[] = [];
  for (const id of shownSets) {
    const set = iconSets.find((item) => item.id === id);
    if (!set || !samples[id])
      throw new Error(`${id}: 세트나 견본이 없다. vp run sets를 먼저 돌린다`);
    rows.push({
      title: set.title,
      count: samples[id].count,
      glyphs: await glyphsOf(id, samples[id].names),
    });
  }
  const icons = Object.values(samples).reduce((sum, item) => sum + item.count, 0);
  const total = { sets: iconSets.length, icons: Math.floor(icons / 1000) * 1000 };
  for (const scheme of ["light", "dark"] as const) {
    const file = join("docs/readme", `sets.${scheme}.svg`);
    await writeFile(file, setsArt(rows, scheme, total));
    console.log(`${file}: 세트 ${rows.length}개`);
  }
}
