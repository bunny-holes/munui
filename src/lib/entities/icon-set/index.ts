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
  catalogUrl,
  fetchCatalog,
  fetchDrawings,
  fetchIndex,
  fetchLocalCatalog,
  fetchSamples,
  fetchSvg,
  fetchTerms,
  termsUrl,
} from "./api/icon-set.request.js";
export {
  composeSvg,
  insertSize,
  insertSizes,
  safeColor,
  svgBox,
  svgDataUrl,
  svgSize,
} from "./lib/compose.util.js";
export { defaultValues, findSet, iconSets } from "./lib/registry.util.js";
export { iconifySpecs, shardCount, shardOf, type IconifySpec } from "./lib/iconify.util.js";
export {
  countAcross,
  crossEntries,
  crossKey,
  joinIndex,
  normalizeText,
  searchAcross,
  searchIcons,
  splitKey,
  type BaseIndex,
  type SearchIndex,
  type TermsIndex,
} from "./lib/search.util.js";
