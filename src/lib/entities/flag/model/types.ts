/** 국기를 자르는 모양. 원과 정사각형은 1:1 그림, 나머지는 4:3 그림에서 자른다. */
export type FlagShape = "circle" | "rounded" | "rect" | "square";

/** 대륙(UN M49의 구분)과, 나라가 아닌 깃발을 모은 world. */
export type FlagRegion = "asia" | "europe" | "africa" | "americas" | "oceania" | "world";

/** 슬라이드에 넣을 모양. 크기(pt)는 긴 변이다. */
export interface FlagLook {
  shape: FlagShape;
  /** 옅은 테두리. 일본, 폴란드처럼 흰 바탕인 국기가 흰 슬라이드에 묻히지 않게 한다. */
  outline: boolean;
  size: number;
}
