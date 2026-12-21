import type {
  DesignLook,
  IconCatalog,
  IconSetDefinition,
  OptionValues,
  SetKind,
  SetSamples,
} from "../model/types.js";

/**
 * Iconify 형식(`@iconify-json/<prefix>`)으로 나오는 세트. 목록을 만들 때 아이콘 그림(body)까지 받아 `sets/<세트>.json`에
 * 넣고, 작업창은 그 목록 하나만 받아 그림을 기기 안에서 만든다. 아이콘마다 바깥에 요청하지 않으니 요청 수 제한에
 * 걸리지 않고, 목록을 받은 뒤에는 인터넷 없이도 그린다.
 */
export interface IconifySpec {
  prefix: string;
  title: string;
  homepage: string;
  license: { name: string; url: string };
  /** 세트 고르기에서 묶는 갈래. 로고(상표)와 그림(이모지, 국기)은 아이콘과 따로 묶어 보인다. 없으면 아이콘이다. */
  kind?: SetKind;
  /** 그림이 제 색을 지녀 색을 바꿀 수 없다(컬러 로고). */
  fixedColor?: boolean;
  /**
   * 같은 아이콘의 모양 갈래. 이름 끝(suffix)으로 나뉜다(예: `home`과 `home-filled`). 첫째가 기본이고, 기본 갈래가
   * 없는 이름은 목록에 넣지 않는다. 없으면 모든 이름이 저마다 한 아이콘이다.
   */
  variants?: readonly { value: string; label: string; suffix: string }[];
  /**
   * 갈래와 상관없는 디자인. 갈래가 있으면 갈래 이름(outline, filled, duotone 등)에서 디자인을 읽고, 이것은 그 위에
   * 더한다. 갈래가 없는 세트는 이것이 디자인 전부다.
   */
  looks?: readonly DesignLook[];
  /**
   * 같은 세트의 다른 판이 따로 나온 Iconify 묶음(예: `icon-park-solid`). 이름 끝에 `suffix`를 붙여 이 세트의 갈래로
   * 합친다. 갈래(variants)에 같은 끝을 적는다.
   */
  merge?: readonly { prefix: string; suffix: string }[];
  /** 목록에서 뺄 이름. 같은 그림의 피부색 갈래처럼 고를 거리가 못 되는 것을 덜어 낸다. */
  exclude?: RegExp;
}

/**
 * 무늬가 싣는 Iconify 세트. 모두 출처 표시 없이 슬라이드에 쓸 수 있는 라이선스(MIT, ISC, Apache-2.0, CC0)다. 출처를
 * 슬라이드에 적어야 하는 CC BY 세트(Solar, Font Awesome 등)는 싣지 않는다.
 */
export const iconifySpecs: readonly IconifySpec[] = [
  {
    prefix: "tabler",
    title: "Tabler Icons",
    homepage: "https://tabler.io/icons",
    license: { name: "MIT", url: "https://github.com/tabler/tabler-icons/blob/master/LICENSE" },
    variants: [
      { value: "outline", label: "Outline", suffix: "" },
      { value: "filled", label: "Filled", suffix: "-filled" },
    ],
  },
  {
    prefix: "ph",
    title: "Phosphor",
    homepage: "https://phosphoricons.com",
    license: { name: "MIT", url: "https://github.com/phosphor-icons/core/blob/main/LICENSE" },
    variants: [
      { value: "regular", label: "Regular", suffix: "" },
      { value: "thin", label: "Thin", suffix: "-thin" },
      { value: "light", label: "Light", suffix: "-light" },
      { value: "bold", label: "Bold", suffix: "-bold" },
      { value: "fill", label: "Fill", suffix: "-fill" },
      { value: "duotone", label: "Duotone", suffix: "-duotone" },
    ],
  },
  {
    prefix: "mdi",
    looks: ["fill"],
    title: "Material Design Icons",
    homepage: "https://pictogrammers.com/library/mdi/",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/Templarian/MaterialDesign/blob/master/LICENSE",
    },
  },
  {
    prefix: "fluent",
    title: "Fluent UI",
    homepage: "https://github.com/microsoft/fluentui-system-icons",
    license: {
      name: "MIT",
      url: "https://github.com/microsoft/fluentui-system-icons/blob/main/LICENSE",
    },
    variants: [
      { value: "regular", label: "Regular", suffix: "-20-regular" },
      { value: "filled", label: "Filled", suffix: "-20-filled" },
    ],
  },
  {
    prefix: "hugeicons",
    looks: ["line"],
    title: "Hugeicons",
    homepage: "https://hugeicons.com",
    license: { name: "MIT", url: "https://icon-sets.iconify.design/hugeicons/" },
  },
  {
    prefix: "mingcute",
    title: "MingCute",
    homepage: "https://www.mingcute.com",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/Richard9394/MingCute/blob/main/LICENSE",
    },
    variants: [
      { value: "line", label: "Line", suffix: "-line" },
      { value: "fill", label: "Fill", suffix: "-fill" },
    ],
  },
  {
    prefix: "ri",
    title: "Remix Icon",
    homepage: "https://remixicon.com",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/Remix-Design/RemixIcon/blob/master/License",
    },
    variants: [
      { value: "line", label: "Line", suffix: "-line" },
      { value: "fill", label: "Fill", suffix: "-fill" },
    ],
  },
  {
    prefix: "carbon",
    looks: ["line"],
    title: "Carbon",
    homepage: "https://carbondesignsystem.com/elements/icons/library/",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/carbon-design-system/carbon/blob/main/LICENSE",
    },
  },
  {
    prefix: "lucide",
    looks: ["line"],
    title: "Lucide",
    homepage: "https://lucide.dev",
    license: { name: "ISC", url: "https://github.com/lucide-icons/lucide/blob/main/LICENSE" },
  },
  {
    prefix: "bi",
    title: "Bootstrap Icons",
    homepage: "https://icons.getbootstrap.com",
    license: { name: "MIT", url: "https://github.com/twbs/icons/blob/main/LICENSE.md" },
    variants: [
      { value: "outline", label: "Outline", suffix: "" },
      { value: "fill", label: "Fill", suffix: "-fill" },
    ],
  },
  {
    prefix: "iconoir",
    title: "Iconoir",
    homepage: "https://iconoir.com",
    license: { name: "MIT", url: "https://github.com/iconoir-icons/iconoir/blob/main/LICENSE" },
    variants: [
      { value: "regular", label: "Regular", suffix: "" },
      { value: "solid", label: "Solid", suffix: "-solid" },
    ],
  },
  {
    prefix: "heroicons",
    title: "Heroicons",
    homepage: "https://heroicons.com",
    license: { name: "MIT", url: "https://github.com/tailwindlabs/heroicons/blob/master/LICENSE" },
    variants: [
      { value: "outline", label: "Outline", suffix: "" },
      { value: "solid", label: "Solid", suffix: "-solid" },
    ],
  },
  {
    prefix: "simple-icons",
    looks: ["brand"],
    title: "Simple Icons (브랜드 로고)",
    homepage: "https://simpleicons.org",
    license: {
      name: "CC0-1.0",
      url: "https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md",
    },
    kind: "logo",
  },
  {
    prefix: "logos",
    looks: ["brand", "color"],
    title: "SVG Logos (컬러 로고)",
    homepage: "https://github.com/gilbarbara/logos",
    license: {
      name: "CC0-1.0",
      url: "https://raw.githubusercontent.com/gilbarbara/logos/master/LICENSE.txt",
    },
    kind: "logo",
    fixedColor: true,
  },
  {
    prefix: "devicon",
    looks: ["brand", "color"],
    title: "Devicon (개발 도구 로고)",
    homepage: "https://devicon.dev",
    license: { name: "MIT", url: "https://github.com/devicons/devicon/blob/master/LICENSE" },
    kind: "logo",
    fixedColor: true,
    variants: [
      { value: "mark", label: "로고만", suffix: "" },
      { value: "wordmark", label: "글자 포함", suffix: "-wordmark" },
    ],
  },
  {
    prefix: "icon-park-outline",
    merge: [
      { prefix: "icon-park-solid", suffix: "-solid" },
      { prefix: "icon-park-twotone", suffix: "-twotone" },
    ],
    variants: [
      { value: "outline", label: "Outline", suffix: "" },
      { value: "solid", label: "Solid", suffix: "-solid" },
      { value: "duotone", label: "Two Tone", suffix: "-twotone" },
    ],
    title: "IconPark",
    homepage: "https://iconpark.oceanengine.com",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/bytedance/IconPark/blob/master/LICENSE",
    },
  },
  {
    prefix: "tdesign",
    title: "TDesign",
    homepage: "https://tdesign.tencent.com/icons",
    license: { name: "MIT", url: "https://github.com/Tencent/tdesign-icons/blob/main/LICENSE" },
    variants: [
      { value: "outline", label: "Outline", suffix: "" },
      { value: "filled", label: "Filled", suffix: "-filled" },
    ],
  },
  {
    prefix: "mynaui",
    title: "Myna UI",
    homepage: "https://mynaui.com/icons",
    license: { name: "MIT", url: "https://github.com/praveenjuge/mynaui-icons/blob/main/LICENSE" },
    variants: [
      { value: "outline", label: "Outline", suffix: "" },
      { value: "solid", label: "Solid", suffix: "-solid" },
    ],
  },
  {
    prefix: "uil",
    merge: [
      { prefix: "uis", suffix: "-solid" },
      { prefix: "uim", suffix: "-mono" },
      { prefix: "uit", suffix: "-thin" },
    ],
    variants: [
      { value: "line", label: "Line", suffix: "" },
      { value: "solid", label: "Solid", suffix: "-solid" },
      { value: "duotone", label: "Monochrome", suffix: "-mono" },
      { value: "thin", label: "Thinline", suffix: "-thin" },
    ],
    title: "Unicons",
    homepage: "https://iconscout.com/unicons",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/Iconscout/unicons/blob/master/LICENSE",
    },
  },
  {
    prefix: "majesticons",
    title: "Majesticons",
    homepage: "https://www.majesticons.com",
    license: { name: "MIT", url: "https://github.com/halfmage/majesticons/blob/main/LICENSE" },
    variants: [
      { value: "line", label: "Line", suffix: "-line" },
      { value: "solid", label: "Solid", suffix: "" },
    ],
  },
  {
    prefix: "gravity-ui",
    title: "Gravity UI",
    homepage: "https://gravity-ui.com/icons",
    license: { name: "MIT", url: "https://github.com/gravity-ui/icons/blob/main/LICENSE" },
    variants: [
      { value: "line", label: "Line", suffix: "" },
      { value: "fill", label: "Fill", suffix: "-fill" },
    ],
  },
  {
    prefix: "octicon",
    title: "Octicons",
    homepage: "https://primer.style/octicons",
    license: { name: "MIT", url: "https://github.com/primer/octicons/blob/main/LICENSE" },
    variants: [
      { value: "line", label: "Line", suffix: "-24" },
      { value: "fill", label: "Fill", suffix: "-fill-24" },
    ],
  },
  {
    prefix: "akar-icons",
    looks: ["line"],
    title: "Akar Icons",
    homepage: "https://akaricons.com",
    license: { name: "MIT", url: "https://github.com/artcoholic/akar-icons/blob/master/LICENSE" },
  },
  {
    // Boxicons 3판. 2판(`bx`, `bxs`)보다 두 배 넘게 많고 같은 이름은 거의 다 든다.
    prefix: "boxicons",
    title: "Boxicons",
    homepage: "https://boxicons.com",
    license: { name: "MIT", url: "https://github.com/box-icons/boxicons-core/blob/main/LICENSE" },
    variants: [
      { value: "regular", label: "Regular", suffix: "" },
      { value: "solid", label: "Solid", suffix: "-filled" },
    ],
  },
  {
    prefix: "duo-icons",
    title: "Duoicons",
    homepage: "https://duoicons.com",
    license: { name: "MIT", url: "https://github.com/fazdiu/duo-icons/blob/master/LICENSE" },
    looks: ["duotone"],
  },
  {
    prefix: "fluent-color",
    title: "Fluent UI Color (컬러 아이콘)",
    homepage: "https://github.com/microsoft/fluentui-system-icons",
    license: {
      name: "MIT",
      url: "https://github.com/microsoft/fluentui-system-icons/blob/main/LICENSE",
    },
    fixedColor: true,
    looks: ["color"],
    // 크기별로 같은 그림이 거듭 나온다(-16, -20, -24 …). 24만 둔다.
    variants: [{ value: "color", label: "Color", suffix: "-24" }],
  },
  {
    prefix: "fluent-emoji-flat",
    looks: ["color"],
    title: "Fluent Emoji (컬러 이모지)",
    homepage: "https://github.com/microsoft/fluentui-emoji",
    license: { name: "MIT", url: "https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE" },
    kind: "picture",
    fixedColor: true,
    // 사람 그림의 피부색 갈래(-light, -medium-dark 등)는 빼고 기본(노란) 그림만 둔다.
    exclude: /-(light|medium-light|medium|medium-dark|dark)$/,
  },
  {
    prefix: "circle-flags",
    looks: ["color"],
    title: "Circle Flags (국기)",
    homepage: "https://github.com/HatScripts/circle-flags",
    license: {
      name: "MIT",
      url: "https://github.com/HatScripts/circle-flags/blob/gh-pages/LICENSE",
    },
    kind: "picture",
    fixedColor: true,
  },
  {
    prefix: "ion",
    title: "Ionicons",
    homepage: "https://ionic.io/ionicons",
    license: { name: "MIT", url: "https://github.com/ionic-team/ionicons/blob/main/LICENSE" },
    // 채운 그림만 있는 로고(logo-*)도 넣으려고 채운 갈래를 기본으로 둔다.
    variants: [
      { value: "filled", label: "Filled", suffix: "" },
      { value: "outline", label: "Outline", suffix: "-outline" },
      { value: "sharp", label: "Sharp", suffix: "-sharp" },
    ],
  },
  {
    prefix: "radix-icons",
    looks: ["line"],
    title: "Radix Icons",
    homepage: "https://www.radix-ui.com/icons",
    license: { name: "MIT", url: "https://github.com/radix-ui/icons/blob/master/LICENSE" },
  },
  {
    prefix: "ant-design",
    title: "Ant Design Icons",
    homepage: "https://ant.design/components/icon",
    license: {
      name: "MIT",
      url: "https://github.com/ant-design/ant-design-icons/blob/master/LICENSE",
    },
    variants: [
      { value: "outline", label: "Outlined", suffix: "-outlined" },
      { value: "filled", label: "Filled", suffix: "-filled" },
      { value: "duotone", label: "Two Tone", suffix: "-twotone" },
    ],
  },
  {
    prefix: "clarity",
    title: "Clarity",
    homepage: "https://core.clarity.design/foundation/icons/",
    license: { name: "MIT", url: "https://github.com/vmware/clarity-assets/blob/master/LICENSE" },
    // 알림 점이 붙은 갈래(-badged, -alerted)는 고를 거리가 못 되어 갈래에 두지 않는다.
    variants: [
      { value: "line", label: "Line", suffix: "-line" },
      { value: "solid", label: "Solid", suffix: "-solid" },
    ],
  },
  {
    prefix: "flowbite",
    title: "Flowbite Icons",
    homepage: "https://flowbite.com/icons/",
    license: { name: "MIT", url: "https://github.com/themesberg/flowbite-icons/blob/main/LICENSE" },
    variants: [
      { value: "outline", label: "Outline", suffix: "-outline" },
      { value: "solid", label: "Solid", suffix: "-solid" },
    ],
  },
  {
    prefix: "lineicons",
    looks: ["line"],
    title: "Lineicons",
    homepage: "https://lineicons.com",
    license: { name: "MIT", url: "https://github.com/LineiconsHQ/Lineicons/blob/main/LICENSE.md" },
  },
  {
    prefix: "mage",
    title: "Mage Icons",
    homepage: "https://mageicons.com",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/Mage-Icons/mage-icons/blob/main/License.txt",
    },
    variants: [
      { value: "line", label: "Line", suffix: "" },
      { value: "fill", label: "Fill", suffix: "-fill" },
    ],
  },
  {
    prefix: "stash",
    title: "Stash Icons",
    homepage: "https://github.com/stash-ui/icons",
    license: { name: "MIT", url: "https://github.com/stash-ui/icons/blob/master/LICENSE" },
    variants: [
      { value: "regular", label: "Regular", suffix: "" },
      { value: "light", label: "Light", suffix: "-light" },
      { value: "solid", label: "Solid", suffix: "-solid" },
      { value: "duotone", label: "Duotone", suffix: "-duotone" },
    ],
  },
  {
    prefix: "proicons",
    looks: ["line"],
    title: "ProIcons",
    homepage: "https://procode-software.github.io/proicons/",
    license: { name: "MIT", url: "https://github.com/ProCode-Software/proicons/blob/main/LICENSE" },
  },
  {
    prefix: "humbleicons",
    looks: ["line"],
    title: "Humbleicons",
    homepage: "https://humbleicons.com",
    license: { name: "MIT", url: "https://github.com/zraly/humbleicons/blob/master/license" },
  },
  {
    prefix: "pixelarticons",
    title: "Pixelarticons (픽셀 아이콘)",
    homepage: "https://pixelarticons.com",
    license: { name: "MIT", url: "https://github.com/halfmage/pixelarticons/blob/master/LICENSE" },
    variants: [
      { value: "regular", label: "Regular", suffix: "" },
      { value: "sharp", label: "Sharp", suffix: "-sharp" },
    ],
  },
  {
    prefix: "si",
    title: "Sargam Icons",
    homepage: "https://github.com/planetabhi/sargam-icons",
    license: {
      name: "MIT",
      url: "https://github.com/planetabhi/sargam-icons/blob/main/LICENSE.txt",
    },
    variants: [
      { value: "line", label: "Line", suffix: "-line" },
      { value: "fill", label: "Fill", suffix: "-fill" },
      { value: "duotone", label: "Duotone", suffix: "-duotone" },
    ],
  },
  {
    prefix: "teenyicons",
    title: "Teenyicons",
    homepage: "https://teenyicons.com",
    license: { name: "MIT", url: "https://github.com/smhmd/teenyicons/blob/master/LICENSE" },
    variants: [
      { value: "outline", label: "Outline", suffix: "-outline" },
      { value: "solid", label: "Solid", suffix: "-solid" },
    ],
  },
  {
    prefix: "coolicons",
    title: "coolicons",
    homepage: "https://coolicons.cool",
    license: { name: "MIT", url: "https://github.com/krystonschwarze/coolicons/blob/main/LICENSE" },
    // 모서리 갈래(-round, -sharp)까지 두면 한 아이콘이 열다섯 벌이 되어 목록이 크다. 기본 모서리만 둔다.
    exclude: /-(round|sharp)$/,
    variants: [
      { value: "line", label: "Line", suffix: "" },
      { value: "fill", label: "Fill", suffix: "-fill" },
      { value: "duotone", label: "Duotone", suffix: "-duotone" },
      { value: "bulk", label: "Bulk", suffix: "-bulk" },
      { value: "duocolor", label: "Duocolor", suffix: "-duocolor" },
    ],
  },
  {
    prefix: "withicons",
    title: "with icons",
    homepage: "https://withicons.com",
    license: { name: "MIT", url: "https://github.com/withevergrow/withicons/blob/main/LICENSE" },
    // 무거운 Engrave, Gloss는 뺀다(둘이 나머지를 합친 만큼 크다).
    exclude: /-(engrave|gloss)$/,
    variants: [
      { value: "regular", label: "Regular", suffix: "" },
      { value: "solid", label: "Solid", suffix: "-solid" },
      { value: "duotone", label: "Duo", suffix: "-duo" },
      { value: "sketch", label: "Sketch", suffix: "-sketch" },
      { value: "blueprint", label: "Blueprint", suffix: "-blueprint" },
    ],
  },
  {
    prefix: "healthicons",
    title: "Health Icons (보건·의료)",
    homepage: "https://healthicons.org",
    license: {
      name: "MIT",
      url: "https://github.com/resolvetosavelives/healthicons/blob/main/LICENSE",
    },
    // 24px 판(-24px)은 같은 그림을 작게 다시 그린 것이라 뺀다.
    exclude: /-24px$/,
    variants: [
      { value: "outline", label: "Outline", suffix: "-outline" },
      { value: "filled", label: "Filled", suffix: "" },
    ],
  },
  {
    prefix: "maki",
    looks: ["fill"],
    title: "Maki (지도 기호)",
    homepage: "https://labs.mapbox.com/maki-icons/",
    license: { name: "CC0-1.0", url: "https://github.com/mapbox/maki/blob/main/LICENSE.txt" },
  },
  {
    prefix: "temaki",
    looks: ["fill"],
    title: "Temaki (지도 기호)",
    homepage: "https://rapideditor.github.io/temaki/docs/",
    license: { name: "CC0-1.0", url: "https://github.com/rapideditor/temaki/blob/main/LICENSE.md" },
  },
  {
    prefix: "pinhead",
    looks: ["fill"],
    title: "Pinhead (지도 기호)",
    homepage: "https://pinhead.ink",
    license: { name: "CC0-1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
  },
  {
    prefix: "icon-park",
    title: "IconPark Color (컬러 아이콘)",
    homepage: "https://iconpark.oceanengine.com",
    license: {
      name: "Apache-2.0",
      url: "https://github.com/bytedance/IconPark/blob/master/LICENSE",
    },
    fixedColor: true,
    looks: ["color"],
  },
  {
    prefix: "withicons-suite",
    // 스타일마다 따로 나온 컬러 묶음(1,200개씩 22벌)을 갈래로 합친다. 다 합치면 목록 하나가 100MB를 넘어 가벼운 넷만 싣는다.
    merge: [
      { prefix: "withicons-sticker", suffix: "-sticker" },
      { prefix: "withicons-bauhaus", suffix: "-bauhaus" },
      { prefix: "withicons-kawaii", suffix: "-kawaii" },
    ],
    variants: [
      { value: "suite", label: "Suite", suffix: "" },
      { value: "sticker", label: "Sticker", suffix: "-sticker" },
      { value: "bauhaus", label: "Bauhaus", suffix: "-bauhaus" },
      { value: "kawaii", label: "Kawaii", suffix: "-kawaii" },
    ],
    title: "with icons Color (컬러 아이콘)",
    homepage: "https://withicons.com",
    license: { name: "MIT", url: "https://github.com/withevergrow/withicons/blob/main/LICENSE" },
    fixedColor: true,
    looks: ["color"],
  },
  {
    prefix: "cryptocurrency",
    looks: ["brand"],
    title: "Cryptocurrency (암호화폐 로고)",
    homepage: "https://github.com/spothq/cryptocurrency-icons",
    license: {
      name: "CC0-1.0",
      url: "https://github.com/spothq/cryptocurrency-icons/blob/master/LICENSE.md",
    },
    kind: "logo",
  },
  {
    prefix: "cryptocurrency-color",
    looks: ["brand", "color"],
    title: "Cryptocurrency Color (컬러 로고)",
    homepage: "https://github.com/spothq/cryptocurrency-icons",
    license: {
      name: "CC0-1.0",
      url: "https://github.com/spothq/cryptocurrency-icons/blob/master/LICENSE.md",
    },
    kind: "logo",
    fixedColor: true,
  },
  {
    prefix: "skill-icons",
    looks: ["brand", "color"],
    title: "Skill Icons (개발 도구 로고)",
    homepage: "https://skillicons.dev",
    license: { name: "MIT", url: "https://github.com/tandpfun/skill-icons/blob/main/LICENSE" },
    kind: "logo",
    fixedColor: true,
  },
  {
    prefix: "vscode-icons",
    looks: ["brand", "color"],
    title: "VSCode Icons (파일 형식 로고)",
    homepage: "https://github.com/vscode-icons/vscode-icons",
    license: {
      name: "MIT",
      url: "https://github.com/vscode-icons/vscode-icons/blob/master/LICENSE",
    },
    kind: "logo",
    fixedColor: true,
  },
  {
    prefix: "noto",
    looks: ["color"],
    title: "Noto Emoji (컬러 이모지)",
    homepage: "https://github.com/googlefonts/noto-emoji",
    license: { name: "Apache-2.0", url: "https://github.com/googlefonts/noto-emoji#license" },
    kind: "picture",
    fixedColor: true,
    // 사람 그림의 피부색 갈래(-light-skin-tone 등)는 빼고 기본(노란) 그림만 둔다.
    exclude: /skin-tone/,
  },
  {
    prefix: "iconito",
    looks: ["color"],
    title: "Iconito Food (음식 그림)",
    homepage: "https://github.com/iconi-to/free-food",
    license: { name: "MIT", url: "https://github.com/iconi-to/free-food/blob/main/LICENSE" },
    kind: "picture",
    fixedColor: true,
  },
  {
    prefix: "flag",
    looks: ["color"],
    title: "Flag Icons (사각 국기)",
    homepage: "https://flagicons.lipis.dev",
    license: { name: "MIT", url: "https://github.com/lipis/flag-icons/blob/main/LICENSE" },
    kind: "picture",
    fixedColor: true,
    variants: [
      { value: "4x3", label: "4:3", suffix: "-4x3" },
      { value: "1x1", label: "1:1", suffix: "-1x1" },
    ],
  },
  {
    prefix: "flagpack",
    looks: ["color"],
    title: "Flagpack (국기)",
    homepage: "https://flagpack.xyz",
    license: { name: "MIT", url: "https://github.com/Yummygum/flagpack-core/blob/main/LICENSE" },
    kind: "picture",
    fixedColor: true,
  },
];

/** 받은 목록의 그림. 세트 id → 목록. 목록을 받는 곳(fetchCatalog)이 채운다. */
const loaded = new Map<string, IconCatalog>();
/** 세트 고르기의 견본 그림. 목록을 받기 전에도 견본은 그린다. */
const sampled = new Map<string, SetSamples>();

/** 그림을 싣는 목록·견본·조각의 공통 모양. */
type Drawings = Pick<IconCatalog, "bodies" | "size" | "sizes">;

/** 전체 세트 검색이 받은 그림 조각. 세트 id → 조각들. */
const sharded = new Map<string, Drawings[]>();

/** 그림 조각 수. 전체 세트 검색은 보이는 아이콘이 든 조각만 받는다. */
export const shardCount = 32;

/** 이름이 드는 조각 번호(0 ~ shardCount-1). 목록을 만들 때와 받을 때 같은 값이어야 한다. */
export function shardOf(name: string): number {
  let hash = 5381;
  for (let at = 0; at < name.length; at += 1) hash = (hash * 33 + name.charCodeAt(at)) >>> 0;
  return hash % shardCount;
}

/** 받은 그림 조각을 기억한다. */
export function rememberShard(setId: string, drawings: Drawings): void {
  const list = sharded.get(setId) ?? sharded.set(setId, []).get(setId)!;
  list.push(drawings);
}

/** 받은 견본을 기억해 목록 없이도 그 아이콘들을 그리게 한다. */
export function rememberSamples(setId: string, samples: SetSamples): void {
  if (samples.bodies) sampled.set(setId, samples);
}

/** 갈래 값 이름에서 읽는 디자인. 이름이 디자인을 말하지 않으면(thin, wordmark 등) null. */
export function lookOfVariant(value: string): DesignLook | null {
  if (["outline", "regular", "line"].includes(value)) return "line";
  if (["filled", "fill", "solid"].includes(value)) return "fill";
  if (value === "duotone") return "duotone";
  return null;
}

/** 받은 목록을 기억해 그 세트의 그림을 만들 수 있게 한다. 그림이 없는 목록은 그냥 둔다. */
export function rememberCatalog(catalog: IconCatalog): void {
  if (catalog.bodies) loaded.set(catalog.set, catalog);
}

/** Iconify 이름(갈래 포함)의 SVG. 목록을 아직 받지 않았거나 없는 이름이면 null. */
export function iconifySvg(setId: string, fullName: string): string | null {
  const sources: (Drawings | undefined)[] = [
    loaded.get(setId),
    sampled.get(setId),
    ...(sharded.get(setId) ?? []),
  ];
  const catalog = sources.find((source) => source?.bodies?.[fullName] !== undefined);
  const body = catalog?.bodies?.[fullName];
  if (body === undefined) return null;
  const [width, height] = catalog?.sizes?.[fullName] ?? catalog?.size ?? [24, 24];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

/** 갈래 이름 끝. 기본 갈래가 첫째다. */
export function variantSuffix(spec: IconifySpec, values: OptionValues): string {
  const variants = spec.variants ?? [];
  return (variants.find((variant) => variant.value === values.style) ?? variants[0])?.suffix ?? "";
}

export function iconifySet(spec: IconifySpec): IconSetDefinition {
  return {
    id: spec.prefix,
    title: spec.title,
    homepage: spec.homepage,
    license: spec.license,
    kind: spec.kind ?? "icon",
    fixedColor: spec.fixedColor ?? false,
    looks: [
      ...(spec.variants ?? []).flatMap((variant) => {
        const look = lookOfVariant(variant.value);
        return look ? [{ look, values: { style: variant.value } }] : [];
      }),
      ...(spec.looks ?? []).map((look) => ({ look, values: {} })),
    ].filter((entry, index, all) => all.findIndex((other) => other.look === entry.look) === index),
    options: spec.variants
      ? [
          {
            kind: "choice",
            key: "style",
            label: "스타일",
            default: spec.variants[0].value,
            choices: spec.variants.map(({ value, label }) => ({ value, label })),
          },
        ]
      : [],
    svgUrl(name, values) {
      // 그 스타일 그림이 없는 아이콘은 기본 스타일로 그린다. 설정에서는 그 값을 숨기지만 목록은 고른 스타일로 그린다.
      const svg =
        iconifySvg(spec.prefix, `${name}${variantSuffix(spec, values)}`) ??
        iconifySvg(spec.prefix, `${name}${variantSuffix(spec, {})}`) ??
        "<svg/>";
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    },
  };
}
