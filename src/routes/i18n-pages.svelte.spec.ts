// 작업창 탭 줄과 작업창 밖 페이지, Worker 오류 코드가 지금 언어로 보이는지 본다.
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import { ApiError, apiErrorOf, setLocale, tError } from "#lib/shared/i18n/index.js";
import "../app.css";
import PaneTabs from "./PaneTabs.view.svelte";
import Privacy from "./privacy/+page.svelte";
import Suggestions from "./suggestions/Suggestions.view.svelte";

afterEach(async () => {
  await setLocale("ko");
});

describe("작업창 탭 줄", () => {
  it("일본어로 바꾸면 탭 이름이 일본어다", async () => {
    await setLocale("ja-JP");
    await render(PaneTabs, {
      tabs: [{ value: "photos", label: "tabs.photos", glyph: "photo" }],
      tab: "photos",
      onTab: vi.fn(),
    });
    await expect.element(page.getByRole("tab", { name: "写真" })).toBeVisible();
    await expect.element(page.getByRole("tablist", { name: "作業ウィンドウ" })).toBeVisible();
  });

  it("방향 키로 옆 탭을 고른다", async () => {
    const onTab = vi.fn();
    await render(PaneTabs, {
      tabs: [
        { value: "icons", label: "tabs.icons", glyph: "shapes" },
        { value: "photos", label: "tabs.photos", glyph: "photo" },
      ],
      tab: "icons",
      onTab,
    });
    page.getByRole("tab", { name: "아이콘" }).element().focus();
    await userEvent.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(onTab).toHaveBeenCalledWith("photos"));
  });
});

describe("작업창 밖 페이지", () => {
  it("건의 페이지가 영어로 보인다", async () => {
    await setLocale("en");
    await render(Suggestions, {
      items: [],
      next: null,
      loading: false,
      failure: null,
      sending: false,
      error: null,
      sent: null,
      onSend: vi.fn(async () => true),
      onEdit: vi.fn(),
      onMore: vi.fn(),
      onRetry: vi.fn(),
    });
    await expect.element(page.getByRole("heading", { name: "Public feedback" })).toBeVisible();
    await expect.element(page.getByText("No public feedback yet.")).toBeVisible();
    await expect.element(page.getByRole("button", { name: "Send" })).toBeVisible();
  });

  it("개인정보처리방침은 한국어가 원문이고, 번역본 머리에 원문이 우선한다고 적는다", async () => {
    const korean = await render(Privacy);
    await expect
      .element(page.getByRole("heading", { level: 1, name: "무늬 개인정보처리방침" }))
      .toBeVisible();
    expect(page.getByText(/원문이 우선합니다/).elements()).toHaveLength(0);
    await korean.unmount();

    await setLocale("en");
    await render(Privacy);
    await expect
      .element(page.getByRole("heading", { level: 1, name: "munui Privacy Policy" }))
      .toBeVisible();
    await expect.element(page.getByText(/the Korean original prevails/)).toBeVisible();
    await expect.element(page.getByRole("link", { name: "feedback page" })).toBeVisible();
  });

  it("일본어 개인정보처리방침에도 원문이 우선한다는 줄이 있다", async () => {
    await setLocale("ja");
    await render(Privacy);
    await expect.element(page.getByText(/韓国語の原文が優先します/)).toBeVisible();
  });
});

describe("Worker 오류 코드", () => {
  it("코드가 있으면 지금 언어의 문구로 옮긴다", async () => {
    const response = Response.json(
      { error: "내용은 2,000자까지입니다.", code: "body_too_long", params: { max: 2000 } },
      { status: 400 },
    );
    const error = await apiErrorOf(response, "건의를 보내지 못했습니다.");
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("body_too_long");
    expect(tError(error, "suggest.sendFailed")).toBe("내용은 2,000자까지입니다.");
    await setLocale("en");
    expect(tError(error, "suggest.sendFailed")).toBe("Feedback can be up to 2,000 characters.");
    await setLocale("ja");
    expect(tError(error, "suggest.sendFailed")).toBe("内容は2,000文字までです。");
  });

  it("숫자 자리는 그 언어의 자릿수 표기로 넣는다", async () => {
    await setLocale("en");
    const error = new ApiError("내용은 2,000자까지입니다.", 400, "body_too_long", { max: 2000 });
    expect(tError(error, "suggest.sendFailed")).toBe("Feedback can be up to 2,000 characters.");
  });

  it("코드가 없으면 받은 글, 글도 없으면 기본 문구다", async () => {
    await setLocale("en");
    const plain = await apiErrorOf(new Response("oops", { status: 500 }), "Could not send.");
    expect(plain.code).toBeNull();
    expect(tError(plain, "suggest.sendFailed")).toBe("Could not send. (500)");
    const unknown = await apiErrorOf(
      Response.json({ error: "모르는 오류", code: "nope" }, { status: 400 }),
      "x",
    );
    expect(tError(unknown, "suggest.sendFailed")).toBe("모르는 오류");
    expect(tError(null, "suggest.sendFailed")).toBe(
      "Could not send. Check your internet connection.",
    );
  });
});
