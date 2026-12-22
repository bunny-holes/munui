import { expect, it } from "vite-plus/test";
import { meaningOf, readingOf, rowsOf, toEnglish } from "./meaning.util.js";

const table = `
tired|지친,피곤하다|疲れた
office worker|회사원,직장인|会社員
asian people|동양인|アジア人
woman|여성|女性
revenue|매출|売上
rising chart|오르는 그래프|上昇グラフ
save money|돈을 아끼다|
cherry blossom|벚꽃|桜
tree|나무|木
mountain|산|山
run|달리다|走る
study|공부|勉強
-|사진,있는|写真
`;
const ko = meaningOf(rowsOf(table).map(({ english, local }) => [english, local[0]]));
const ja = meaningOf(rowsOf(table).map(({ english, local }) => [english, local[1]]));

it("낱말을 차례대로 이어 옮긴다", () => {
  expect(toEnglish("지친 회사원", ko)).toBe("tired office worker");
  expect(toEnglish("벚꽃, 나무", ko)).toBe("cherry blossom tree");
});

it("띄어쓰기를 가리지 않고 가장 긴 표현부터 맞춘다", () => {
  expect(toEnglish("매출이 오르는 그래프", ko)).toBe("revenue rising chart");
  expect(toEnglish("돈을아끼다", ko)).toBe("save money");
});

it("조사와 움직이는 말의 꼴을 푼다", () => {
  expect(toEnglish("산에서 달리고 있는 직장인들", ko)).toBe("mountain run office worker");
  expect(toEnglish("공부하는 여성의 사진", ko)).toBe("study woman");
  expect(toEnglish("피곤한 여성", ko)).toBe("tired woman");
});

it("붙여 쓴 말은 아는 조각을 찾고, 절반도 모르면 버린다", () => {
  expect(toEnglish("벚꽃나무", ko)).toBe("cherry blossom tree");
  expect(toEnglish("桜の木", ja)).toBe("cherry blossom tree");
  expect(toEnglish("疲れた会社員の写真", ja)).toBe("tired office worker");
  expect(toEnglish("가나다라나무", ko)).toBeNull();
});

it("사람을 이르는 말이 겹치면 people을 뺀다", () => {
  expect(toEnglish("동양인 여성", ko)).toBe("asian woman");
  expect(toEnglish("동양인", ko)).toBe("asian people");
});

it("로마자는 그대로 두고, 모르는 말과 버리는 말뿐이면 null이다", () => {
  expect(toEnglish("ai 회사원", ko)).toBe("ai office worker");
  expect(toEnglish("쀍", ko)).toBeNull();
  expect(toEnglish("사진", ko)).toBeNull();
});

it("글자로 알 수 있으면 그 언어로 읽는다", () => {
  expect(readingOf("회의", "en")).toBe("ko");
  expect(readingOf("ねこ", "en")).toBe("ja");
  expect(readingOf("会議", "ja")).toBe("ja");
  expect(readingOf("cat", "ko")).toBe("ko");
});
