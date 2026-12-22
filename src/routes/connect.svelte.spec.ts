import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import "../app.css";
import Connect from "./connect/+page.svelte";

it("휴대폰 너비에서도 주소와 명령이 화면 안에서 접힌다", async () => {
  await page.viewport(390, 844);
  await render(Connect);
  await expect.element(page.getByRole("button", { name: "Claude Code 명령 복사" })).toBeVisible();
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
});
