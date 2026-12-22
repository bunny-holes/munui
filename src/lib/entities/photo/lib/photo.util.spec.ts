import { describe, expect, it } from "vite-plus/test";
import { photoBox, photoKey } from "./photo.util.js";

describe("photoBox", () => {
  it("비율을 지키며 슬라이드의 정한 비율 안에 맞춘다", () => {
    expect(photoBox({ width: 1920, height: 1080 }, 100)).toEqual({ width: 960, height: 540 });
    expect(photoBox({ width: 3000, height: 1000 }, 50)).toEqual({ width: 480, height: 160 });
  });

  it("세로 사진은 높이에 맞춘다", () => {
    expect(photoBox({ width: 1000, height: 2000 }, 50)).toEqual({ width: 135, height: 270 });
  });
});

it("열쇠는 제공처와 번호다", () => {
  expect(photoKey({ source: "pexels", id: "12" })).toBe("pexels/12");
});
