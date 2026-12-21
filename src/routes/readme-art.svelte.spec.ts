import { afterEach, describe, expect, it } from "vite-plus/test";
import { cdp } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import "../app.css";
import HeroMotion from "./HeroMotion.view.svelte";
import { standaloneSvg } from "./svg-art.js";
import { sceneList } from "./text-snapshot.js";

document.documentElement.dataset.theme = "meok";

// README 머리의 사용 장면 그림. 소개 페이지 첫 화면 그림(HeroMotion)을 그대로 떼어 내므로, 그림이 바뀌면 이 시험이
// 어긋남을 알리고 -u로 README 그림도 같이 고친다. 세트 견본 그림은 `vp run readme-art`가 만든다.
async function reduceMotion(on: boolean): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: on ? "reduce" : "" }],
  });
}

afterEach(() => reduceMotion(false));

describe("README 그림", () => {
  it("떼어 낸 파일은 원래 그림과 같은 장면을 그린다", async () => {
    await reduceMotion(true);
    const { container } = await render(HeroMotion);
    const svg = container.querySelector<SVGSVGElement>("figure svg")!;
    const holder = document.createElement("div");
    holder.style.width = "482px";
    holder.innerHTML = standaloneSvg(svg, "light");
    document.body.append(holder);
    expect(sceneList(holder.querySelector("svg")!)).toBe(sceneList(svg));
    holder.remove();
  });

  for (const scheme of ["light", "dark"] as const) {
    it(`사용 장면 (${scheme})`, async () => {
      const { container } = await render(HeroMotion);
      const svg = container.querySelector<SVGSVGElement>("figure svg")!;
      const art = standaloneSvg(svg, scheme);
      // 움직임과 색이 파일 안에 들어 있다.
      expect(art).toContain("@keyframes");
      expect(art).toContain(scheme === "light" ? 'fill="#101010"' : 'fill="#fafafa"');
      await expect(art).toMatchFileSnapshot(`../../docs/readme/hero.${scheme}.svg`);
    });
  }
});
