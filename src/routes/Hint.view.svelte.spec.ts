import { afterEach, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import "../app.css";
import Hint from "./Hint.view.svelte";

document.documentElement.dataset.theme = "meok";

let button: HTMLButtonElement;
afterEach(() => button.remove());

it("키보드로 옮기면 이름을 바로 띄우고, 떠나면 title을 돌려놓는다", async () => {
  const { container } = await render(Hint);
  const hint = container.querySelector<HTMLElement>(".hint")!;
  button = document.createElement("button");
  button.title = "도움말";
  document.body.prepend(button);

  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(button);
  await expect.poll(() => hint.matches(":popover-open")).toBe(true);
  expect(hint.textContent.trim()).toBe("도움말");
  // 브라우저의 툴팁이 겹쳐 뜨지 않게 거두어 둔다.
  expect(button.title).toBe("");

  await userEvent.keyboard("{Escape}");
  await expect.poll(() => hint.matches(":popover-open")).toBe(false);
  expect(button.title).toBe("도움말");
});

it("가리키면 잠시 뒤에 뜬다", async () => {
  const { container } = await render(Hint);
  button = document.createElement("button");
  button.title = "기록";
  button.textContent = "단추";
  document.body.prepend(button);
  await page.getByRole("button", { name: "단추" }).hover();
  await expect.poll(() => container.querySelector(".hint")!.matches(":popover-open")).toBe(true);
});
