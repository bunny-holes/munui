import type { IconSetDefinition, OptionValues } from "../model/types.js";
import { flagSet } from "./flags.util.js";
import { iconifySet, iconifySpecs } from "./iconify.util.js";
import { materialSymbols } from "./material-symbols.util.js";

/**
 * 무늬가 아는 아이콘 세트. 첫째가 기본이다. Material Symbols는 Google에서 그림을 받고, 국기는 잘라 둔 파일을 받고, 나머지는 Iconify 형식으로
 * 목록에 그림까지 실어 둔다(`iconifySpecs`에 하나를 더하면 세트가 는다).
 */
export const iconSets: readonly IconSetDefinition[] = [
  materialSymbols,
  flagSet,
  ...iconifySpecs.map(iconifySet),
];

/** 세트가 정한 기본값. */
export function defaultValues(set: IconSetDefinition): OptionValues {
  return Object.fromEntries(set.options.map((option) => [option.key, option.default]));
}
