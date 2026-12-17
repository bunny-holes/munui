// 빌드한 CSS가 소개 페이지 그림의 움직임을 지켰는지 본다. `vp run build`가 빌드 뒤에 돈다.
// CSS 압축은 이름 없는 animation 축약형을 `animation:none`으로 줄여 길이를 버린 적이 있다. 개발 서버와 시험은 압축하지
// 않아 빌드한 산출물에서만 드러난다.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

/** 그림이 움직이는 칸(HeroMotion의 `.m`)의 규칙마다 8초 길이가 남았는지 보고, 어긋난 규칙을 돌려준다. */
export function brokenMotionRules(css: string): string[] {
  const rules = [...css.matchAll(/\.m\.svelte-[\w-]+\{[^}]*\}/g)].map(([rule]) => rule);
  if (rules.length === 0) return ["HeroMotion의 .m 규칙이 없다"];
  return rules.filter((rule) => !rule.includes("animation-duration:8s"));
}

if (import.meta.main) {
  const dir = join(import.meta.dirname, "..", "build", "_app", "immutable", "assets");
  const files = (await readdir(dir)).filter((name) => name.endsWith(".css"));
  const css = (await Promise.all(files.map((name) => readFile(join(dir, name), "utf8")))).join(
    "\n",
  );
  const broken = brokenMotionRules(css);
  if (broken.length > 0) {
    console.error(`빌드한 CSS에서 소개 페이지 그림의 움직임이 사라졌다:\n${broken.join("\n")}`);
    process.exit(1);
  }
  console.log("빌드한 CSS: 소개 페이지 그림의 움직임 길이(8초)가 남아 있다");
}
