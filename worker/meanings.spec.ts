import { expect, it } from "vite-plus/test";
import { meanings, spokenIn } from "./meanings.js";

it("한자로만 쓴 말은 일본어로 읽어 뜻 표에서 찾는다", () => {
  expect(spokenIn("公園")).toBe("ja");
  expect(meanings[spokenIn("公園")]).toBe(meanings.ja);
});

it("한글은 한국어, 가나는 일본어, 로마자는 영어로 읽는다", () => {
  expect(["공원", "コーヒー", "park"].map(spokenIn)).toEqual(["ko", "ja", "en"]);
});
