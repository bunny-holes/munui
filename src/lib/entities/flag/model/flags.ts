import type { FlagRegion } from "./types.js";

/**
 * 대륙마다의 국기 코드(ISO 3166, 소문자). 나누는 기준은 UN M49다. 제 깃발이 없어 다른 나라 국기를 그대로 쓰는 무인도와
 * 주 깃발은 뺀다. 영국의 네 나라는 따로 쓰는 일이 많아 둔다.
 */
const codes: Record<FlagRegion, string> = {
  asia: "ae af am az bd bh bn bt cn cy ge hk id il in iq ir jo jp kg kh kp kr kw kz la lb lk mm mn mo mv my np om ph pk ps qa sa sg sy th tj tl tm tr tw uz vn ye",
  europe:
    "ad al at ax ba be bg by ch cz de dk ee es fi fo fr gb gb-eng gb-nir gb-sct gb-wls gg gi gr hr hu ie im is it je li lt lu lv mc md me mk mt nl no pl pt ro rs ru se si sk sm ua va xk",
  africa:
    "ao bf bi bj bw cd cf cg ci cm cv dj dz eg eh er et ga gh gm gn gq gw io ke km lr ls ly ma mg ml mr mu mw mz na ne ng re rw sc sd sh sl sn so ss st sz td tf tg tn tz ug yt za zm zw",
  americas:
    "ag ai ar aw bb bl bm bo bq br bs bz ca cl co cr cu cw dm do ec fk gd gf gl gp gs gt gy hn ht jm kn ky lc mf mq ms mx ni pa pe pm pr py sr sv sx tc tt us uy vc ve vg vi",
  oceania: "as au cc ck cx fj fm gu ki mh mp nc nf nr nu nz pf pg pn pw sb tk to tv vu wf ws",
  world: "un eu asean nato afu arab aq",
};

export const flagRegions = Object.keys(codes) as FlagRegion[];

/** 대륙 → 국기 코드들. */
export const flagsIn = Object.fromEntries(
  Object.entries(codes).map(([region, list]) => [region, list.split(" ")]),
) as Record<FlagRegion, string[]>;

export const flagCodes: string[] = flagRegions.flatMap((region) => flagsIn[region]);

/** 처음에 맨 앞에 보이는 국기. */
export const popularFlags = "kr us jp cn eu gb de fr ca au in vn".split(" ");

/** Intl이 이름을 모르는 깃발: 영어, 한국어, 일본어. */
export const ownNames: Record<string, { en: string; ko: string; ja: string }> = {
  "gb-eng": { en: "England", ko: "잉글랜드", ja: "イングランド" },
  "gb-nir": { en: "Northern Ireland", ko: "북아일랜드", ja: "北アイルランド" },
  "gb-sct": { en: "Scotland", ko: "스코틀랜드", ja: "スコットランド" },
  "gb-wls": { en: "Wales", ko: "웨일스", ja: "ウェールズ" },
  un: { en: "United Nations", ko: "유엔", ja: "国際連合" },
  asean: { en: "ASEAN", ko: "아세안", ja: "ASEAN" },
  nato: { en: "NATO", ko: "나토", ja: "NATO" },
  afu: { en: "African Union", ko: "아프리카 연합", ja: "アフリカ連合" },
  arab: { en: "Arab League", ko: "아랍 연맹", ja: "アラブ連盟" },
};

/** 흔히 부르는 다른 이름. 언어와 상관없이 함께 찾는다. */
export const otherNames: Record<string, string> = {
  ae: "uae 두바이",
  asean: "동남아시아 국가 연합 동남아 東南アジア諸国連合",
  au: "오스트레일리아 australian",
  br: "brazilian",
  ca: "canadian",
  cd: "콩고민주공화국 drc",
  cf: "중앙아프리카공화국",
  cg: "콩고공화국",
  ch: "swiss",
  ci: "아이보리코스트 ivory coast 象牙海岸",
  cn: "중화인민공화국 prc chinese",
  cv: "cape verde",
  cz: "체코공화국 czech republic",
  de: "german 獨逸",
  es: "spanish 에스파냐",
  eu: "유럽연합 european union 유로 eu",
  fr: "french",
  gb: "uk britain england 잉글랜드 대영제국 英国 british english",
  ge: "그루지야",
  in: "indian",
  it: "italian 이태리",
  jp: "japanese 닛폰 日本国",
  kp: "조선 dprk",
  kr: "한국 남한 태극기 korea 南韓 korean",
  mk: "마케도니아",
  mm: "버마 burma",
  mx: "mexican",
  nato: "북대서양 조약 기구 北大西洋条約機構",
  nl: "화란 홀란드 holland dutch",
  ru: "russian",
  se: "swedish",
  sz: "스와질란드 swaziland",
  th: "thai",
  tl: "east timor",
  tr: "터키 turkey turkish",
  tw: "타이완 taiwan 臺灣",
  un: "국제연합 국제 연합 un",
  us: "usa 성조기 america 아메리카 米国 american",
  va: "교황청 holy see",
  vn: "월남 vietnamese",
  za: "남아공 남아프리카공화국",
};
