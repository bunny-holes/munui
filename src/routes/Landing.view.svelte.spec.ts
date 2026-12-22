import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { cdp, page } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import "../app.css";
import { contrastTable, formatTable, layoutTree, platform, sceneList } from "./text-snapshot.js";

// 소개 페이지 문서(app.html)와 같은 테마.
document.documentElement.dataset.theme = "meok";
import Landing from "./Landing.view.svelte";

/** 움직임 줄이기 설정을 켜거나 끈다. */
async function reduceMotion(on: boolean): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: on ? "reduce" : "" }],
  });
}

/** 첫 화면의 움직이는 그림. */
function scene(container: HTMLElement): SVGSVGElement {
  return container.querySelector("figure svg")!;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await reduceMotion(false);
  await page.viewport(320, 720);
});

describe("Landing.view", () => {
  it("첫 화면에 한 줄 소개와 작업창을 쓰는 그림이 있고, 그림은 낭독하지 않는다", async () => {
    const { container } = await render(Landing);
    await expect.element(page.getByRole("heading", { level: 1, name: "무늬" })).toBeVisible();
    await expect.element(page.getByText(/^아이콘 \d+벌을 엮은 견본첩\.$/)).toBeVisible();
    await expect
      .element(page.getByText(/^작업창에서 아이콘을 고르고 굵기를 정한 뒤/))
      .toBeVisible();
    expect(scene(container).getAttribute("aria-hidden")).toBe("true");
  });

  it("견본은 벌마다 같은 뜻 여섯 칸을 두고, 견본을 받으면 그림을 채운다", async () => {
    const names = ["home", "search", "star", "favorite", "settings", "person"];
    const { container, rerender } = await render(Landing);
    const rows = () => [...container.querySelectorAll("#specimen li")];
    expect(rows().length).toBeGreaterThanOrEqual(10);
    expect(container.querySelectorAll("#specimen img").length).toBe(0);
    await rerender({ samples: { "material-symbols": { count: 6, names } } });
    expect(rows()[0].querySelectorAll("img").length).toBe(6);
  });

  it("그림은 돌다가 멈추기 단추로 멈추고 이어 보기로 다시 돈다", async () => {
    const { container } = await render(Landing);
    const animations = scene(container).getAnimations({ subtree: true });
    expect(animations.length).toBeGreaterThan(0);
    expect(new Set(animations.map((item) => item.playState))).toEqual(new Set(["running"]));

    await page.getByRole("button", { name: "멈추기" }).click();
    await expect.element(page.getByRole("button", { name: "이어 보기" })).toBeVisible();
    expect(new Set(animations.map((item) => item.playState))).toEqual(new Set(["paused"]));

    await page.getByRole("button", { name: "이어 보기" }).click();
    await expect.element(page.getByRole("button", { name: "멈추기" })).toBeVisible();
    expect(new Set(animations.map((item) => item.playState))).toEqual(new Set(["running"]));
  });

  it("움직임 줄이기 설정이면 돌지 않고 마지막 장면을 보이며 멈추기 단추도 없다", async () => {
    await reduceMotion(true);
    const { container } = await render(Landing);
    const svg = scene(container);
    expect(svg.getAnimations({ subtree: true })).toEqual([]);
    // 슬라이드의 하트는 굵은 모양으로 두 배 늘어나 있고, 칸은 골라져 있다.
    expect(getComputedStyle(svg.querySelector(".placed")!).scale).toBe("2");
    expect(getComputedStyle(svg.querySelector(".picked")!).opacity).toBe("1");
    expect(container.querySelector("figure button")!.checkVisibility()).toBe(false);
  });

  it("두 그림의 마지막 장면이 지금 작업창 배치를 그린다", async () => {
    // 움직임 줄이기 설정이면 두 그림 모두 마지막 장면(첫 화면: 넣고 늘린 뒤, PowerPoint에서: 두 번 눌러 넣기)에 멈춘다.
    await reduceMotion(true);
    await page.viewport(1280, 900);
    const { container } = await render(Landing);
    await expect(sceneList(scene(container))).toMatchFileSnapshot(
      "__snapshots__/HeroMotion.scene.txt",
    );
    const ribbon = container.querySelector<SVGSVGElement>(
      '#install-panel svg[viewBox="0 0 480 220"]',
    )!;
    expect(ribbon.dataset.phase).toBe("3");
    await expect(sceneList(ribbon)).toMatchFileSnapshot("__snapshots__/RibbonMotion.scene.txt");
  });

  it("운영체제 탭을 바꾸면 그 설치 명령이 보이고, 화살표로도 옮긴다", async () => {
    await render(Landing);
    await page.getByRole("tab", { name: "Windows" }).click();
    await expect
      .element(
        page
          .getByRole("button", { name: "Windows 설치 명령 복사" })
          .getByText("irm https://munui.xiyo.dev/install.ps1 | iex", { exact: true }),
      )
      .toBeVisible();

    await page.getByRole("tab", { name: "Mac" }).click();
    await expect
      .element(page.getByRole("tab", { name: "Mac" }))
      .toHaveAttribute("aria-selected", "true");
    await expect
      .element(
        page
          .getByRole("button", { name: "Mac 설치 명령 복사" })
          .getByText("curl -fsSL https://munui.xiyo.dev/install.sh | sh", { exact: true }),
      )
      .toBeVisible();

    page
      .getByRole("tab", { name: "Mac" })
      .element()
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await expect
      .element(page.getByRole("tab", { name: "Windows" }))
      .toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("tab-windows");
  });

  it("복사 단추는 명령을 복사하고 잠깐 체크로 바뀐다", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await render(Landing);
    await page.getByRole("tab", { name: "Windows" }).click();
    const button = page.getByRole("button", { name: "Windows 설치 명령 복사" });
    await button.click();
    expect(write).toHaveBeenCalledWith("irm https://munui.xiyo.dev/install.ps1 | iex");
    await expect
      .element(button.element().querySelector("path")!)
      .toHaveAttribute("d", "M3.5 10.5l4.5 4.5 8.5-10");
    // 무엇을 복사했는지 토스트로 보인다.
    const toast = page.getByText("복사했습니다");
    await expect.element(toast).toBeVisible();
    expect(toast.element().parentElement!.textContent).toContain(
      "irm https://munui.xiyo.dev/install.ps1 | iex",
    );
  });

  it("명령어 복사 단계의 복사 단추도 지금 운영체제의 설치 명령을 복사하고, 클릭하라고 적혀 있다", async () => {
    const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await render(Landing);
    await page.getByRole("tab", { name: "Mac" }).click();
    const button = page.getByRole("button", { name: "명령어 복사하기" });
    await expect.element(button.getByText("눌러서 복사")).toBeVisible();
    await button.click();
    expect(write).toHaveBeenCalledWith("curl -fsSL https://munui.xiyo.dev/install.sh | sh");
    await expect.element(page.getByText("복사했습니다")).toBeVisible();
  });

  it("설치하기 그림은 단계 칸과 같은 단계를 보이고, 멈추기로 세운다", async () => {
    await render(Landing);
    await page.getByRole("tab", { name: "Windows" }).click();
    const steps = page.getByRole("list", { name: "Windows에 설치하는 단계" });
    await expect
      .element(steps.getByRole("listitem").nth(0))
      .toHaveAttribute("aria-current", "step");
    await expect
      .element(steps.getByRole("listitem").nth(1), { timeout: 5500 })
      .toHaveAttribute("aria-current", "step");
    await page.getByRole("button", { name: "설치 그림 멈추기" }).click();
    await expect.element(page.getByRole("button", { name: "설치 그림 다시 보기" })).toBeVisible();
    const terminal = document.querySelector<SVGElement>("#install-panel svg[data-phase]")!;
    const phase = terminal.dataset.phase;
    await new Promise((resolve) => setTimeout(resolve, 4200));
    expect(terminal.dataset.phase).toBe(phase);
  });

  it("Windows 탭에는 실제 화면을 찍은 설치 영상이 있고 눌러야 재생한다. Mac 탭에는 없다", async () => {
    const { container } = await render(Landing);
    await page.getByRole("tab", { name: "Windows" }).click();
    const video = container.querySelector<HTMLVideoElement>("#install-panel video")!;
    expect(video.controls).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.preload).toBe("none");
    expect(video.paused).toBe(true);
    expect(video.getAttribute("poster")).toBe("/install-windows.jpg");
    expect(video.querySelector("source")!.getAttribute("src")).toBe("/install-windows.mp4");
    await expect.element(page.getByText("실제 화면 · 33초 · 소리 없음")).toBeVisible();
    await page.getByRole("tab", { name: "Mac" }).click();
    expect(container.querySelector("#install-panel video")).toBeNull();
  });

  it("아래 줄 링크가 있고 관리자용 manifest 링크는 없다", async () => {
    await render(Landing);
    expect(page.getByRole("link", { name: "manifest.xml 받기" }).elements()).toEqual([]);
    await expect
      .element(page.getByRole("link", { name: "건의하기" }))
      .toHaveAttribute("href", "/suggestions");
    await expect
      .element(page.getByRole("link", { name: "지원" }))
      .toHaveAttribute("href", "/support");
    await expect
      .element(page.getByRole("link", { name: "개인정보처리방침" }))
      .toHaveAttribute("href", "/privacy");
  });

  it("쪽 안 링크는 머리줄 아래에 멈추고, 움직임 줄이기 설정이 없을 때만 부드럽게 옮긴다", async () => {
    await render(Landing);
    const root = getComputedStyle(document.documentElement);
    expect(root.scrollPaddingTop).toBe("56px");
    expect(root.scrollBehavior).toBe("smooth");
    await reduceMotion(true);
    expect(getComputedStyle(document.documentElement).scrollBehavior).toBe("auto");
  });

  for (const width of [1280, 1024, 768, 390, 320]) {
    it(`숫자 띠의 숫자가 칸 안에 다 든다 (${width}px)`, async () => {
      await page.viewport(width, 800);
      const { container } = await render(Landing);
      const numbers = [...container.querySelectorAll<HTMLElement>(".stat")];
      expect(numbers.map((item) => item.textContent)).toContain("81,000+");
      for (const item of numbers) {
        const box = item.parentElement!;
        expect(box.scrollWidth, item.textContent!).toBeLessThanOrEqual(box.clientWidth);
      }
    });
  }

  it("머리줄과 아래 줄에서 GitHub 저장소로 간다", async () => {
    await render(Landing);
    const repo = "https://github.com/bunny-holes/munui";
    await expect
      .element(page.getByRole("banner").getByRole("link", { name: "GitHub 저장소" }))
      .toHaveAttribute("href", repo);
    await expect
      .element(page.getByRole("contentinfo").getByRole("link", { name: "GitHub" }))
      .toHaveAttribute("href", repo);
  });

  it("체험 작업창이 보낸 아이콘을 체험 슬라이드에 얹고, 비우기로 치운다", async () => {
    const { container } = await render(Landing);
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';
    window.dispatchEvent(
      new MessageEvent("message", { origin: location.origin, data: { type: "munui:insert", svg } }),
    );
    // 다른 출처의 메시지는 받지 않는다.
    window.dispatchEvent(
      new MessageEvent("message", {
        origin: "https://example.com",
        data: { type: "munui:insert", svg },
      }),
    );
    await expect.poll(() => container.querySelectorAll("#try img").length).toBe(1);
    expect(container.querySelector("#try img")!.getAttribute("src")).toBe(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    );
    await page.getByRole("button", { name: "비우기" }).click();
    await expect.poll(() => container.querySelectorAll("#try img").length).toBe(0);
  });

  it("아래 줄의 라이선스는 라이선스 페이지로 간다", async () => {
    await render(Landing);
    await expect
      .element(page.getByRole("link", { name: "라이선스" }))
      .toHaveAttribute("href", "/license");
  });

  it("자주 묻는 것은 한 번에 하나만 펼친다", async () => {
    const { container } = await render(Landing);
    await page.getByText(/^어떻게 지우나요/).click();
    await page.getByText(/^인터넷이 필요한가요/).click();
    const open = [...container.querySelectorAll("details")].filter((item) => item.open);
    expect(open).toHaveLength(1);
    expect(open[0].querySelector("summary")?.textContent).toContain("인터넷이 필요한가요?");
  });

  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    it(`배치와 색 대비 (${width}×${height}, 라이트)`, async () => {
      // 처음 열 때 떠오르는 움직임과 스크롤 연출 없이, 다 그려진 정적인 모습을 잰다.
      await reduceMotion(true);
      await page.viewport(width, height);
      const { container } = await render(Landing);
      await page.getByRole("tab", { name: "Windows" }).click();
      await expect.element(page.getByRole("heading", { level: 1, name: "무늬" })).toBeVisible();

      window.scrollTo(0, 0);
      // 자주 묻는 것의 질문(summary)은 펼치는 단추로 읽힌다.
      await expect(layoutTree(container, { SUMMARY: "button" })).toMatchFileSnapshot(
        `__snapshots__/Landing.layout.${width}.${platform}.txt`,
      );
      // 펼친 답의 글자도 잰다.
      for (const item of container.querySelectorAll("details")) {
        item.removeAttribute("name");
        item.open = true;
      }
      const rows = contrastTable(container);
      await expect(formatTable(rows)).toMatchFileSnapshot(
        `__snapshots__/Landing.contrast.${width}.md`,
      );
      expect(rows.filter((row) => !row.disabled && row.ratio < 4.5)).toEqual([]);
    });
  }
});
