// 텍스트 스냅숏: 접근성 트리와 박스, 색 대비. 화면 시험이 같이 쓴다.

/** 박스 크기는 운영체제의 기본 글꼴을 따라 1px씩 달라진다. 배치 스냅숏은 운영체제마다 따로 둔다. */
export const platform = navigator.platform.startsWith("Mac") ? "mac" : "windows";
const implicitRoles: Record<string, string> = {
  A: "link",
  BUTTON: "button",
  SELECT: "combobox",
  IMG: "img",
  UL: "list",
  HEADER: "banner",
  MAIN: "main",
  FOOTER: "contentinfo",
  NAV: "navigation",
  H1: "heading",
  H2: "heading",
  H3: "heading",
  TEXTAREA: "textbox",
};

export function roleOf(el: Element, extra: Record<string, string> = {}): string | null {
  const explicit = el.getAttribute("role");
  if (explicit) return explicit;
  if (el instanceof HTMLInputElement) {
    return (
      {
        search: "searchbox",
        checkbox: "checkbox",
        radio: "radio",
        color: "color",
        range: "slider",
      }[el.type] ?? "textbox"
    );
  }
  if (el.tagName === "SECTION") return el.hasAttribute("aria-label") ? "region" : null;
  if (el.tagName === "P") return "paragraph";
  return extra[el.tagName] ?? implicitRoles[el.tagName] ?? null;
}

function text(el: Element): string {
  return (el.textContent ?? "").replace(/\s+/g, " ").trim();
}

function nameOf(el: Element): string {
  const label = el.getAttribute("aria-label");
  if (label) return label;
  const labelledBy = el.getAttribute("aria-labelledby");
  const labelEl = labelledBy ? document.getElementById(labelledBy) : null;
  if (labelEl) return text(labelEl);
  if (el instanceof HTMLImageElement) return el.alt;
  if (el instanceof HTMLFieldSetElement) return text(el.querySelector("legend") ?? el);
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLSelectElement ||
    el instanceof HTMLTextAreaElement
  ) {
    const span = el.closest("label")?.querySelector("span");
    return span ? text(span) : "";
  }
  if (["UL", "MAIN", "HEADER", "NAV"].includes(el.tagName)) return "";
  if (el.tagName === "FOOTER") return "";
  return text(el);
}

function stateOf(el: Element): string {
  const states: string[] = [];
  if (el.getAttribute("aria-pressed") === "true") states.push("pressed");
  if ((el as HTMLButtonElement).disabled) states.push("disabled");
  const checkable = el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type);
  if (checkable && el.checked) states.push("checked");
  if (el instanceof HTMLSelectElement) states.push(`value=${el.value}`);
  const valuetext = el.getAttribute("aria-valuetext");
  if (el instanceof HTMLInputElement && !checkable)
    states.push(valuetext ? `value=${el.value} "${valuetext}"` : `value=${el.value}`);
  return states.length ? ` [${states.join(", ")}]` : "";
}

/** 역할이 있는 요소를 들여쓴 트리로 적는다. 줄마다 역할, 이름, 상태, 박스(x,y 너비×높이)다. */
export function layoutTree(root: Element, extra: Record<string, string> = {}): string {
  const lines: string[] = [];
  const walk = (el: Element, depth: number) => {
    // 접힌 <details> 안처럼 그려지지 않는 것은 트리에서 뺀다.
    if (!el.checkVisibility()) return;
    const role = roleOf(el, extra);
    let next = depth;
    if (role && !el.closest(".sr-only")) {
      const box = el.getBoundingClientRect();
      const name = nameOf(el);
      lines.push(
        `${"  ".repeat(depth)}${role}${name ? ` "${name}"` : ""}${stateOf(el)} @ ${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}×${Math.round(box.height)}`,
      );
      next = depth + 1;
    }
    if (el.tagName === "SELECT") return;
    for (const child of el.children) walk(child, next);
  };
  walk(root, 0);
  return lines.join("\n");
}

const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;

/** 어떤 CSS 색이든(oklch 포함) sRGB로 바꾼다. 캔버스에 칠해 읽는다. */
function rgba(color: string): [number, number, number, number] {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

function hex([r, g, b]: number[]): string {
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

function backgroundOf(el: Element): [number, number, number] {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const [r, g, b, a] = rgba(getComputedStyle(node).backgroundColor);
    if (a > 0.99) return [r, g, b];
    if (a > 0) return [r, g, b].map((c) => Math.round(c * a + 255 * (1 - a))) as never;
  }
  return [255, 255, 255];
}

function luminance([r, g, b]: number[]): number {
  const [R, G, B] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrast(a: number[], b: number[]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export interface ContrastRow {
  what: string;
  fg: string;
  bg: string;
  ratio: number;
  disabled: boolean;
}

/** 글자가 있는 요소마다 글자색, 배경색, 대비를 잰다. 비활성 요소는 WCAG가 대비를 요구하지 않아 따로 표시한다. */
export function contrastTable(root: Element): ContrastRow[] {
  const rows: ContrastRow[] = [];
  const seen = new Set<string>();
  for (const el of root.querySelectorAll("p, button, a, span, label, option, dt, dd")) {
    if (el.closest(".sr-only") || el.tagName === "OPTION" || !el.checkVisibility()) continue;
    const own = [...el.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    );
    if (!own) continue;
    const style = getComputedStyle(el);
    const fg = rgba(style.color);
    const bg = backgroundOf(el);
    const what = `${el.tagName.toLowerCase()} "${text(el).slice(0, 24)}"`;
    if (seen.has(what)) continue;
    seen.add(what);
    rows.push({
      what,
      fg: hex(fg),
      bg: hex(bg),
      ratio: Math.round(contrast(fg, bg) * 100) / 100,
      disabled: (el as HTMLButtonElement).disabled === true,
    });
  }
  return rows;
}

export function formatTable(rows: ContrastRow[]): string {
  return [
    "| 요소 | 글자 | 배경 | 대비 | AA(4.5) |",
    "| --- | --- | --- | --- | --- |",
    ...rows.map(
      (row) =>
        `| ${row.what} | ${row.fg} | ${row.bg} | ${row.ratio.toFixed(2)} | ${row.disabled ? "비활성" : row.ratio >= 4.5 ? "통과" : "미달"} |`,
    ),
  ].join("\n");
}

const shapeTags = new Set([
  "rect",
  "circle",
  "ellipse",
  "path",
  "polygon",
  "polyline",
  "line",
  "use",
  "text",
]);

/** 칠이나 선의 색. 칠하지 않으면 null. */
function paintOf(value: string): string | null {
  if (!value || value === "none") return null;
  const color = rgba(value);
  return color[3] > 0 ? hex(color) : null;
}

/**
 * 창 없이 그린 장면: SVG 그림에서 지금 보이는 도형을 그리는 차례대로 적는다. 줄마다 모양, viewBox 단위의 박스(움직임과
 * 변형을 더한 자리, 소수 한 자리), 칠과 선의 색이다. 글자는 글꼴마다 박스가 달라 내용과 놓인 점(x, y)만 적는다.
 * 숨긴 것(opacity 0, display none)과 <defs> 안의 원본은 뺀다.
 */
export function sceneList(svg: SVGSVGElement): string {
  // 화면 픽셀이 아니라 그림의 좌표계(viewBox)에서 잰다. 그림이 몇 px로 그려지든 같은 값이 나온다.
  const toView = svg.getScreenCTM()!.inverse();
  const visible = (el: Element): boolean => {
    for (let node: Element | null = el; node && node !== svg; node = node.parentElement) {
      if (["defs", "symbol"].includes(node.tagName)) return false;
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0)
        return false;
    }
    return true;
  };
  const round = (n: number) => Math.round(n * 10) / 10;
  const lines: string[] = [];
  for (const el of svg.querySelectorAll<SVGGraphicsElement>("*")) {
    if (!shapeTags.has(el.tagName) || !visible(el)) continue;
    const style = getComputedStyle(el);
    const fill = paintOf(style.fill);
    const stroke = paintOf(style.stroke);
    if (!fill && !stroke) continue;
    const paint = [fill && `fill=${fill}`, stroke && `stroke=${stroke}`].filter(Boolean).join(" ");
    if (el.tagName === "text") {
      lines.push(`text "${text(el)}" @ ${el.getAttribute("x")},${el.getAttribute("y")} ${paint}`);
      continue;
    }
    // 도형의 박스 네 귀를 움직임과 변형까지 더해 그림 좌표로 옮긴다.
    const box = el.getBBox();
    const matrix = toView.multiply(el.getScreenCTM()!);
    const corners = [
      [box.x, box.y],
      [box.x + box.width, box.y],
      [box.x, box.y + box.height],
      [box.x + box.width, box.y + box.height],
    ].map(([x, y]) => new DOMPoint(x, y).matrixTransform(matrix));
    const xs = corners.map((point) => point.x);
    const ys = corners.map((point) => point.y);
    const [x, y] = [Math.min(...xs), Math.min(...ys)];
    const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
    lines.push(`${el.tagName} @ ${round(x)},${round(y)} ${round(w)}×${round(h)} ${paint}`);
  }
  return lines.join("\n");
}
