import type { IconLook, IconSetDefinition, OptionValues } from "../model/types.js";

/** 국기를 자르는 모양. 원과 정사각형은 1:1 그림, 나머지는 4:3 그림에서 자른다. */
export const flagShapes = ["circle", "rounded", "rect", "square"] as const;
export type FlagShape = (typeof flagShapes)[number];

/**
 * 국기 세트. 그림은 `vp run sets`가 Flag Icons 원본을 모양마다 잘라 `sets/flags/<모양>/<나라 코드>.svg`로 둔 것이고, 옅은 테두리가 없는
 * 것은 `<모양>-plain`에 있다. 모양은 접힌 설정이 아니라 배경 자리에 국기 그림으로 보인다.
 */
export const flagSet: IconSetDefinition = {
  id: "flags",
  title: "국기",
  kind: "picture",
  fixedColor: true,
  homepage: "https://flagicons.lipis.dev",
  license: { name: "MIT", url: "https://github.com/lipis/flag-icons/blob/main/LICENSE" },
  looks: [{ look: "color", values: {} }],
  options: [
    {
      kind: "choice",
      key: "style",
      label: "국기 모양",
      default: "circle",
      choices: [
        { value: "circle", label: "원" },
        { value: "rounded", label: "둥근 사각형" },
        { value: "rect", label: "사각형" },
        { value: "square", label: "정사각형" },
      ],
      placement: "shape",
    },
    { kind: "toggle", key: "outline", label: "옅은 테두리", default: true, placement: "shape" },
  ],
  svgUrl(name, values) {
    const shape = flagShapes.find((item) => item === values.style) ?? "circle";
    return `sets/flags/${shape}${values.outline === false ? "-plain" : ""}/${name}.svg`;
  },
};

/** 모양이 곧 바탕인 세트(국기)는 뒤에 배경을 치지 않는다. */
export const lookOn = (set: IconSetDefinition, look: IconLook): IconLook =>
  set.options.some((option) => option.placement === "shape")
    ? { ...look, background: "none" }
    : look;

/** 국기 세트가 지닌 이름: 나라 코드와 국제기구. */
const nation = /^([a-z]{2}|gb-(eng|nir|sct|wls)|asean|nato|afu|arab)$/;
/** Circle Flags에서 국기 세트와 겹치는 이름. 나머지(미국의 주, 지역, 옛 깃발)만 싣는다. */
export const nationInCircleFlags = new RegExp(`${nation.source}|^(european-union|united-nations)$`);

/**
 * 국기 세트가 셋(circle-flags, flag, flagpack)이던 때에 남긴 아이콘을 지금 자리로 옮긴다. 즐겨찾기와 기록, 슬라이드의 꼬리표,
 * 이미 나눠 준 그림 주소가 계속 통하게 한다.
 */
export function movedIcon<T extends { setId: string; name: string; values: OptionValues }>(
  icon: T,
): T {
  if (!["circle-flags", "flag", "flagpack"].includes(icon.setId)) return icon;
  const name = { "european-union": "eu", "united-nations": "un" }[icon.name] ?? icon.name;
  if (!nation.test(name))
    return icon.setId === "circle-flags" ? icon : { ...icon, setId: "circle-flags", values: {} };
  const round = icon.setId === "circle-flags";
  const style = round ? "circle" : icon.values.style === "1x1" ? "square" : "rect";
  return { ...icon, setId: flagSet.id, name, values: { style, outline: true } };
}
