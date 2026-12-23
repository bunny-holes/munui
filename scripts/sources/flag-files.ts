// 국기 탭이 쓰는 그림을 Flag Icons 목록에서 `sets/flags/<비율>/<코드>.svg`로 하나씩 낸다. 목록 하나가 4MB가 넘어, 보이는
// 국기만 받게 파일로 나눈다.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { IconCatalog } from "../../src/lib/entities/icon-set/index.js";
import { flagCodes } from "../../src/lib/entities/flag/index.js";

const ratios = ["4x3", "1x1"] as const;

/** 국기 파일들: 자리(`1x1/kr.svg`) → SVG. 목록에 없는 국기가 있으면 던진다. */
export function flagFiles(
  catalog: Pick<IconCatalog, "bodies" | "size" | "sizes">,
): [string, string][] {
  return ratios.flatMap((ratio) =>
    flagCodes.map((code): [string, string] => {
      const name = `${code}-${ratio}`;
      const body = catalog.bodies?.[name];
      if (!body) throw new Error(`국기 그림이 없다: ${name}`);
      const [width, height] = catalog.sizes?.[name] ?? catalog.size ?? [512, 512];
      return [
        `${ratio}/${code}.svg`,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>`,
      ];
    }),
  );
}

export async function writeFlagFiles(out: string, catalog: IconCatalog): Promise<void> {
  for (const ratio of ratios) await mkdir(join(out, "flags", ratio), { recursive: true });
  const files = flagFiles(catalog);
  await Promise.all(files.map(([path, svg]) => writeFile(join(out, "flags", path), svg)));
  console.log(`flags: 국기 ${flagCodes.length}개, 그림 ${files.length}개`);
}
