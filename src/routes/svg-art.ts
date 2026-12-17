// 화면의 SVG 그림을 한 파일로 떼어 낸다. README처럼 페이지 밖에서 <img>로 보일 때 쓴다(`readme-art.svelte.spec.ts`).

/** 계산된 색을 #rrggbb로. 칠하지 않으면 none. */
function hexOf(value: string): string {
  if (!value || value === "none") return "none";
  const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  canvas.fillStyle = value;
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
  if (a === 0) return "none";
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Svelte 컴포넌트가 그린 SVG를 스타일까지 담은 한 파일로 만든다.
 * - 칠과 선은 화면이 계산한 색을 요소마다 속성으로 적는다. 다크는 color-scheme을 dark로 두고 읽는다.
 * - 움직임은 컴포넌트의 scoped CSS(같은 svelte-* class가 든 규칙과 @keyframes, @media)를 그대로 옮긴다.
 */
export function standaloneSvg(svg: SVGSVGElement, scheme: "light" | "dark"): string {
  const scope = [svg, ...svg.querySelectorAll("*")]
    .flatMap((el) => [...el.classList])
    .find((name) => name.startsWith("svelte-"));
  if (!scope) throw new Error("svelte scope class가 없다");
  const css: string[] = [];
  for (const sheet of document.styleSheets) {
    for (const rule of sheet.cssRules) if (rule.cssText.includes(scope)) css.push(rule.cssText);
  }

  const clone = svg.cloneNode(true) as SVGSVGElement;
  const originals = [svg, ...svg.querySelectorAll("*")];
  const copies = [clone, ...clone.querySelectorAll("*")];
  // 화면이 실제로 칠한 색을 읽는다. 다크는 문서의 color-scheme을 잠깐 dark로 두어 light-dark()가 뒤 색을 고르게 한다.
  const root = document.documentElement;
  const before = root.style.colorScheme;
  root.style.colorScheme = scheme;
  originals.forEach((el, index) => {
    const style = getComputedStyle(el);
    copies[index].setAttribute("fill", hexOf(style.fill));
    copies[index].setAttribute("stroke", hexOf(style.stroke));
  });
  root.style.colorScheme = before;
  clone.removeAttribute("aria-hidden");
  clone.removeAttribute("data-paused");
  const view = svg.viewBox.baseVal;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(view.width));
  clone.setAttribute("height", String(view.height));
  clone.insertAdjacentHTML("afterbegin", `<style>${css.join("\n")}</style>`);
  return `${new XMLSerializer().serializeToString(clone)}\n`;
}
