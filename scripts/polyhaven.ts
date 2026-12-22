// Poly Haven의 하늘·풍경 파노라마와 질감 목록을 받아 worker/polyhaven.json으로 줄여 둔다. 그곳의 API에는 찾기가 없고 목록이
// 2MB라, 검색할 때마다 받지 않고 미리 만들어 둔다. 새 그림을 들이려면 다시 돌린다: vp run polyhaven
//
// 이용 조건(https://polyhaven.com/our-api): 상업 이용까지 무료. 요청에 앱 이름을 밝히고, 화면에 출처를 보인다.
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

type Asset = {
  name: string;
  tags: string[];
  categories: string[];
  authors: Record<string, string>;
  download_count: number;
};

async function listOf(
  type: "hdris" | "textures",
): Promise<[string, Asset & { texture: number }][]> {
  const response = await fetch(`https://api.polyhaven.com/assets?type=${type}`, {
    headers: { "User-Agent": "munui/1.0" },
  });
  if (!response.ok) throw new Error(`Poly Haven ${type}: ${response.status}`);
  const assets = Object.entries((await response.json()) as Record<string, Asset>);
  return assets.map(([id, asset]) => [id, { ...asset, texture: Number(type === "textures") }]);
}

const assets = (await Promise.all([listOf("hdris"), listOf("textures")])).flat();
/** 인기 순. 한 줄에 하나: [이름표, 이름, 만든 사람, 찾을 말, 텍스처면 1]. */
const rows = assets
  .sort(([, a], [, b]) => b.download_count - a.download_count)
  .map(([id, { name, tags, categories, authors, texture }]) => {
    const words = new Set(
      [...tags, ...categories].flatMap((tag) => tag.toLowerCase().split(/[^a-z0-9]+/)),
    );
    words.delete("");
    return [id, name, Object.keys(authors).join(", "), [...words].join(" "), texture];
  });
const lines = rows.map((row) => `  ${JSON.stringify(row)}`).join(",\n");
await writeFile(join(import.meta.dirname, "..", "worker", "polyhaven.json"), `[\n${lines}\n]\n`);
console.log(`Poly Haven ${rows.length}개`);
