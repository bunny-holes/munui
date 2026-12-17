// Windows 개발자 등록용 manifest(`static/manifest.windows.xml`)를 `static/manifest.xml`에서 만든다. `vp run manifest`로 돈다.
// install.ps1은 manifest 폴더를 공유 폴더 카탈로그로 등록하고, 그 경로를 읽지 못할 때만 레지스트리(WEF\Developer)로
// 등록한다. 레지스트리로 등록한 추가 기능은 PowerPoint를 켠 뒤 스토어 창(홈 > 추가 기능 > 더 많은 추가 기능)을 한 번 열기
// 전에는 리본 명령(VersionOverrides) 설치가 실패해 "추가 기능 로드 중 오류"가 난다(PowerPoint 16.0.17932에서 확인,
// OfficeDev/office-js#6973). 리본 명령을 빼면 홈 > 추가 기능 > 무늬로 처음부터 열린다.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const HEADER = `<!--
  무늬 PowerPoint 추가 기능의 Windows 개발자 등록용 manifest. install.ps1이 공유 폴더 등록을 못 할 때 받는다.
  리본 명령(VersionOverrides)이 없다.
  손으로 고치지 않는다. manifest.xml을 고치고 vp run manifest로 다시 만든다.
-->`;

/** manifest에서 리본 명령(VersionOverrides)을 빼고 머리 주석을 개발자 등록용으로 바꾼다. 줄 끝은 LF로 맞춘다. */
export function withoutCommands(source: string): string {
  const xml = source.replaceAll("\r\n", "\n");
  const commands = /\n[ \t]*<VersionOverrides[\s\S]*?<\/VersionOverrides>/;
  const header = /<!--[\s\S]*?-->/;
  if (!commands.test(xml)) throw new Error("manifest에 VersionOverrides가 없다");
  if (!header.test(xml)) throw new Error("manifest에 머리 주석이 없다");
  return xml.replace(commands, "").replace(header, HEADER);
}

if (import.meta.main) {
  const dir = join(import.meta.dirname, "..", "static");
  const source = await readFile(join(dir, "manifest.xml"), "utf8");
  await writeFile(join(dir, "manifest.windows.xml"), withoutCommands(source));
  console.log("static/manifest.windows.xml을 만들었다");
}
