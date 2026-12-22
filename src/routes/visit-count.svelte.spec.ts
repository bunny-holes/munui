// 방문 통계는 허용한 뒤에만 세고, 거두면 멈추는지 본다.
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import "../app.css";
import AskVisits from "./AskVisits.view.svelte";
import { VisitCount } from "./visit-count.svelte.js";

const setting = () => {
  const load = vi.fn(() => true);
  const reload = vi.fn();
  return { load, reload, count: new VisitCount(load, reload) };
};

beforeEach(() => localStorage.removeItem("munui.visits"));

describe("VisitCount", () => {
  it("고르기 전과 거절한 뒤에는 세지 않고, 거절하면 다시 묻지 않는다", () => {
    const { count, load } = setting();
    count.start();
    expect(count.asking).toBe(true);
    count.choose("no");
    const again = new VisitCount(load);
    again.start();
    expect(again.asking).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });

  it("허용하면 한 번만 싣고, 거두면 페이지를 새로 연다", () => {
    const { count, load, reload } = setting();
    count.start();
    count.choose("yes");
    count.start();
    expect(load).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    count.choose("no");
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("브라우저가 추적을 거부한다고 알리면 묻지 않는다", () => {
    vi.stubGlobal("navigator", { globalPrivacyControl: true });
    const { count, load } = setting();
    count.start();
    vi.unstubAllGlobals();
    expect(count.asking).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });
});

it("허용과 거절을 같은 크기로 두고, 고른 것을 알린다", async () => {
  await page.viewport(390, 844);
  const onChoose = vi.fn();
  await render(AskVisits, { onChoose });
  const yes = page.getByRole("button", { name: "허용" });
  const no = page.getByRole("button", { name: "거절" });
  const widths = [yes, no].map((button) => button.element().getBoundingClientRect().width);
  expect(Math.abs(widths[0] - widths[1])).toBeLessThan(2);
  await no.click();
  expect(onChoose).toHaveBeenCalledWith("no");
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
});
