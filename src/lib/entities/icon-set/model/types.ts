/** 아이콘 하나. 세트 목록(`static/sets/<세트>.json`)의 한 줄이다. */
export interface IconEntry {
  /** 세트 안에서 아이콘을 가리키는 이름. SVG 주소에 그대로 들어간다. */
  name: string;
  /** 검색어. 이름에 없는 낱말로도 찾게 한다. */
  tags: string[];
  /**
   * 사용자 언어의 검색어: 그 말의 이름, 비슷한 말, 모양, 쓰이는 뜻. `scripts/terms.ts`가 언어마다 한 번 만들어 둔 것을
   * `vp run sets`가 언어별 파일(`sets/terms/<언어>/<세트>.json`)로 내고, 작업창이 사용자 언어의 것만 받아 끼운다.
   * `normalizeText`를 거친 글이다. 없는 세트와 언어도 있다.
   */
  terms?: string[];
  /**
   * 이 아이콘에서 골라도 모양이 바뀌지 않는 설정 값. 키는 설정, 값은 그 설정의 값들이다(예: `{ style: ["sharp"],
   * fill: [true] }`). `scripts/inert.ts`가 만든 것을 `vp run sets`가 합치고, 작업창은 이 값들을 빼고 보인다.
   */
  inert?: Record<string, OptionValue[]>;
  category: string;
  /** 클수록 많이 쓰인다. 검색 결과에서 같은 점수끼리 앞에 둔다. */
  popularity: number;
}

/** `vp run sets`가 세트마다 만드는 목록. 작업창이 처음 열릴 때 받는다. */
export interface IconCatalog {
  set: string;
  /** 목록을 만든 원본 주소. */
  source: string;
  icons: IconEntry[];
  /**
   * 그림을 목록에 함께 싣는 세트(Iconify)의 SVG 속(body). 키는 갈래까지 붙은 이름이다(예: `home-filled`). 없으면
   * 세트가 주는 주소에서 그림을 받는다(Material Symbols).
   */
  bodies?: Record<string, string>;
  /** bodies의 기본 크기 [너비, 높이]. */
  size?: [number, number];
  /** 기본 크기와 다른 그림의 크기. 로고처럼 그림마다 너비가 다를 때 쓴다. */
  sizes?: Record<string, [number, number]>;
}

/** 세트 고르기에서 거르는 디자인: 선, 면, 두 톤, 컬러, 로고(상표). */
export type DesignLook = "line" | "fill" | "duotone" | "color" | "brand";

/**
 * 세트 고르기에 보이는 견본(`static/sets/samples.json`의 한 세트). 모든 세트에서 같은 뜻의 아이콘(집, 검색, 별…)을
 * 골라 디자인을 나란히 견주게 한다. Iconify 세트는 그림(body)을 함께 싣는다.
 */
export interface SetSamples {
  count: number;
  names: string[];
  bodies?: Record<string, string>;
  size?: [number, number];
  sizes?: Record<string, [number, number]>;
}

/** 세트 고르기의 묶음: 아이콘, 로고(상표), 그림(이모지, 국기). */
export type SetKind = "icon" | "logo" | "picture";

export type OptionValue = string | number | boolean;
export type OptionValues = Record<string, OptionValue>;

export interface OptionChoice {
  value: string | number;
  label: string;
}

/** 세트가 고르게 하는 값 하나. 화면은 종류만 보고 그린다. */
export type IconSetOption =
  | {
      kind: "choice";
      key: string;
      label: string;
      choices: OptionChoice[];
      default: string | number;
      /**
       * "panel"이면 접힌 설정이 아니라 넣기 판에 셀렉트 슬라이더로 둔다. 굵기나 선 두께처럼 넣을 때마다 손대는 값에
       * 쓰고, 단계는 choices 순서다. "shape"면 배경 자리에 그 모양으로 그린 그림을 나란히 둔다(국기).
       */
      placement?: "panel" | "shape";
    }
  | {
      kind: "toggle";
      key: string;
      label: string;
      default: boolean;
      /** 모양 고르기 옆에 둔다. */
      placement?: "shape";
    };

/** 단계 중 하나를 고르는 값. 넣기 판의 셀렉트 슬라이더가 받는다. */
export type ChoiceOption = Extract<IconSetOption, { kind: "choice" }>;

export interface IconSetLicense {
  name: string;
  url: string;
}

/**
 * 아이콘 세트 하나를 붙이는 계약. 세트를 더하려면 이것 하나와 목록을 만드는 원본(`scripts/sources`)을 둔다.
 * 화면 코드는 바꾸지 않는다.
 */
export interface IconSetDefinition {
  id: string;
  title: string;
  /** 로고(상표) 세트는 아이콘 세트와 따로 묶어 보인다. 없으면 아이콘이다. */
  kind?: SetKind;
  /** 그림이 제 색을 지녀 색을 바꿀 수 없으면 true(컬러 로고). 그때는 색 설정을 두지 않는다. */
  fixedColor?: boolean;
  homepage: string;
  license: IconSetLicense;
  options: IconSetOption[];
  /**
   * 이 세트가 지닌 디자인과, 그 디자인으로 그리는 설정 값. 세트 고르기에서 디자인으로 거르고, 거른 디자인으로 세트를
   * 고르면 그 값으로 시작한다(예: 면을 거르고 Tabler를 고르면 Filled).
   */
  looks: { look: DesignLook; values: OptionValues }[];
  /** 고른 값으로 그린 아이콘 SVG의 주소. 미리보기와 넣기가 같은 주소를 쓴다. */
  svgUrl(name: string, values: OptionValues): string;
}

export type BackgroundShape = "none" | "square" | "rounded" | "circle";

/** 슬라이드에 넣을 모양. 색은 `#rrggbb`다. 크기(pt)는 아이콘의 긴 변이고, 없으면 `insertSize`다. */
export interface IconLook {
  color: string;
  background: BackgroundShape;
  backgroundColor: string;
  size?: number;
}
