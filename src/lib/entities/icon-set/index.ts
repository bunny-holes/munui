export type {
  BackgroundShape,
  ChoiceOption,
  DesignLook,
  IconCatalog,
  IconEntry,
  IconLook,
  IconSetDefinition,
  IconSetOption,
  OptionChoice,
  OptionValue,
  OptionValues,
  SetKind,
  SetSamples,
} from "./model/types.js";
export {
  fetchDrawings,
  fetchIndex,
  fetchLocalCatalog,
  fetchSamples,
  fetchSvg,
} from "./api/icon-set.request.js";
export {
  composeSvg,
  growthOf,
  insertSize,
  insertSizes,
  safeColor,
  svgBox,
  svgDataUrl,
  svgSize,
  withBackground,
} from "./lib/compose.util.js";
export { pngOfSvg } from "./lib/raster.util.js";
export { flagSet, flagShapes, lookOn, movedIcon, type FlagShape } from "./lib/flags.util.js";
export { defaultValues, iconSets } from "./lib/registry.util.js";
export { iconifySpecs, shardCount, shardOf, type IconifySpec } from "./lib/iconify.util.js";
export {
  countAcross,
  crossEntries,
  crossKey,
  normalizeText,
  searchAcross,
  searchIcons,
  splitKey,
  type BaseIndex,
  type SearchHint,
  type SearchIndex,
  type TermsIndex,
} from "./lib/search.util.js";
