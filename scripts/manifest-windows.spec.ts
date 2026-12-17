import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vite-plus/test";
import { withoutCommands } from "./manifest-windows.ts";

const dir = join(import.meta.dirname, "..", "static");
/** 줄 끝은 작업 폴더마다 다를 수 있어(autocrlf) LF로 맞춰 읽는다. */
const read = async (name: string) =>
  (await readFile(join(dir, name), "utf8")).replaceAll("\r\n", "\n");

describe("withoutCommands", () => {
  it("리본 명령만 빼고 작업창 주소와 판은 그대로 둔다", async () => {
    const source = await read("manifest.xml");
    const windows = withoutCommands(source);
    expect(windows).not.toContain("<VersionOverrides");
    expect(windows).not.toContain("<FunctionFile");
    expect(windows).toContain('<SourceLocation DefaultValue="https://munui.xiyo.dev/pane"/>');
    const version = /<Version>[^<]+<\/Version>/;
    expect(windows.match(version)?.[0]).toBe(source.match(version)?.[0]);
    expect(windows.trimEnd().endsWith("</OfficeApp>")).toBe(true);
  });

  it("리본 명령이 없는 manifest는 거절한다", () => {
    expect(() => withoutCommands("<!-- 머리 --><OfficeApp></OfficeApp>")).toThrow();
  });

  it("저장소의 manifest.windows.xml이 manifest.xml에서 만든 것과 같다", async () => {
    expect(await read("manifest.windows.xml")).toBe(withoutCommands(await read("manifest.xml")));
  });
});
