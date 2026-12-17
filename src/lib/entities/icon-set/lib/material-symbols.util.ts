import type { IconSetDefinition, OptionValues } from "../model/types.js";

const base = "https://fonts.gstatic.com/s/i/short-term/release";

const styles = ["outlined", "rounded", "sharp"] as const;
/** 굵기와 디자이너에게 익숙한 글꼴 굵기 이름. Google은 이 일곱 단계만 SVG로 내준다. */
const weights = [
  [100, "Thin"],
  [200, "ExtraLight"],
  [300, "Light"],
  [400, "Regular"],
  [500, "Medium"],
  [600, "SemiBold"],
  [700, "Bold"],
] as const;

function pick<T extends string | number>(list: readonly T[], value: unknown, fallback: T): T {
  return list.includes(value as T) ? (value as T) : fallback;
}

/**
 * Google이 내놓는 SVG 경로의 변형 부분. 기본값(굵기 400, 채움 없음)은 빼고 `wght`, `fill` 순으로 붙인다. 모두
 * 기본값이면 `default`다. 다른 순서나 `wght400`은 404다. 그레이드는 0, 광학 크기는 48로 둔다.
 */
export function materialVariant(values: OptionValues): string {
  const weight = pick(
    weights.map(([value]) => value),
    values.weight,
    400,
  );
  const parts = [weight !== 400 ? `wght${weight}` : "", values.fill === true ? "fill1" : ""].join(
    "",
  );
  return parts === "" ? "default" : parts;
}

/** Google Material Symbols. 스타일 셋과 채움은 설정에서, 굵기는 넣기 판에서 고른다. */
export const materialSymbols: IconSetDefinition = {
  id: "material-symbols",
  title: "Material Symbols",
  homepage: "https://fonts.google.com/icons",
  license: {
    name: "Apache-2.0",
    url: "https://github.com/google/material-design-icons/blob/master/LICENSE",
  },
  looks: [
    { look: "line", values: { fill: false } },
    { look: "fill", values: { fill: true } },
  ],
  options: [
    {
      kind: "choice",
      key: "style",
      label: "스타일",
      default: "outlined",
      choices: [
        { value: "outlined", label: "Outlined" },
        { value: "rounded", label: "Rounded" },
        { value: "sharp", label: "Sharp" },
      ],
    },
    { kind: "toggle", key: "fill", label: "채움", default: false },
    {
      kind: "choice",
      key: "weight",
      label: "굵기",
      default: 400,
      placement: "panel",
      choices: weights.map(([value, name]) => ({ value, label: `${value} ${name}` })),
    },
  ],
  svgUrl(name, values) {
    const style = pick(styles, values.style, "outlined");
    return `${base}/materialsymbols${style}/${encodeURIComponent(name)}/${materialVariant(values)}/48px.svg`;
  },
};
