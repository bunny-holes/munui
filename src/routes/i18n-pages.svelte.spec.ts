// 작업창 밖 페이지와 AI 만들기 탭, Worker 오류 코드가 지금 언어로 보이는지 본다.
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "vitest-browser-svelte";
import type { AiSet } from "#lib/entities/ai-set/index.js";
import { ApiError, apiErrorOf, setLocale, tError } from "#lib/shared/i18n/index.js";
import "../app.css";
import AiMakerView from "./AiMaker.view.svelte";
import PaneTabs from "./PaneTabs.view.svelte";
import Privacy from "./privacy/+page.svelte";
import SharedSetView from "./s/[[id]]/SharedSet.view.svelte";
import Suggestions from "./suggestions/Suggestions.view.svelte";

const names = ["컵", "원두", "주전자", "빵", "케이크", "메뉴판", "영수증", "간판"];
const aiSet: AiSet = {
  id: "AbCdEf123456",
  topic: "커피 가게",
  style: "glyph",
  names,
  // 그린 칸이 있으면 그림을 개발 서버의 /api에서 받으려 하므로 모두 아직 없는 칸으로 둔다.
  ready: Array(8).fill(false),
  versions: Array(8).fill(0),
  createdAt: "2026-12-21T00:00:00Z",
  mine: false,
};

function maker() {
  return render(AiMakerView, {
    topic: "",
    style: "glyph",
    quota: { left: 3, limit: 40, costs: { set: 8, sketch: 4, redraw: 1 } },
    costs: { set: 8, sketch: 4, redraw: 1 },
    busy: null,
    error: null,
    saved: [],
    current: null,
    cells: [],
    selected: null,
    done: 0,
    canMake: false,
    reported: false,
    linkCopied: false,
    redrawing: null,
    canRedraw: false,
    cellUrl: () => "",
    look: { color: "#1f1f1f", background: "none", backgroundColor: "#ffffff" },
    preview: null,
    canInsert: false,
    insertBusy: false,
    insertError: null,
    copied: false,
    onTopic: vi.fn(),
    onStyle: vi.fn(),
    onMake: vi.fn(),
    onOpen: vi.fn(),
    onForget: vi.fn(),
    onAddShared: vi.fn(),
    onClose: vi.fn(),
    onSelect: vi.fn(),
    onPick: vi.fn(),
    onRetry: vi.fn(),
    onRedraw: vi.fn(),
    onReport: vi.fn(),
    onCopyLink: vi.fn(),
    onLook: vi.fn(),
    onInsert: vi.fn(),
    onCopy: vi.fn(),
  });
}

afterEach(async () => {
  await setLocale("ko");
});

describe("AI 만들기와 작업창 탭", () => {
  it("한국어가 원본이다", async () => {
    await maker();
    await expect
      .element(page.getByRole("heading", { name: "AI 아이콘 세트 만들기" }))
      .toBeVisible();
    await expect.element(page.getByText("오늘 그림 3/40장 남음")).toBeVisible();
    await expect.element(page.getByRole("button", { name: "만들기 · 8장" })).toBeInTheDocument();
    // 남은 장수가 세트 하나에 모자라면 그렇다고 알린다.
    await expect.element(page.getByText(/오늘 남은 그림이 3장이라/)).toBeVisible();
  });

  it("영어로 바꾸면 폼과 남은 수가 영어다", async () => {
    await setLocale("en-US");
    await maker();
    await expect.element(page.getByRole("heading", { name: "Make an AI icon set" })).toBeVisible();
    await expect.element(page.getByText("3/40 pictures left today")).toBeVisible();
    await expect
      .element(page.getByPlaceholder("Topic (e.g. coffee shop, camping, accounting)"))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Make · 8 pictures" }))
      .toBeInTheDocument();
    await expect.element(page.getByRole("radiogroup", { name: "Image style" })).toBeVisible();
  });

  it("일본어로 바꾸면 탭 이름이 일본어다", async () => {
    await setLocale("ja-JP");
    await render(PaneTabs, { tab: "find", onTab: vi.fn() });
    await expect.element(page.getByRole("tab", { name: "検索" })).toBeVisible();
    await expect.element(page.getByRole("tab", { name: "作成" })).toBeVisible();
    await expect.element(page.getByRole("tablist", { name: "作業ウィンドウ" })).toBeVisible();
  });
});

describe("작업창 밖 페이지", () => {
  it("공유 세트 페이지가 일본어로 보인다", async () => {
    await setLocale("ja-JP");
    await render(SharedSetView, {
      set: aiSet,
      failure: null,
      saved: false,
      reported: false,
      copied: null,
      error: null,
      shareUrl: "https://munui.xiyo.dev/s/AbCdEf123456",
      onCopy: vi.fn(),
      onSave: vi.fn(),
      onReport: vi.fn(),
    });
    await expect.element(page.getByText("AI アイコンセット")).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "munui の作業ウィンドウの一覧に追加" }))
      .toBeVisible();
    await expect.element(page.getByText("このセットを通報する")).toBeVisible();
    expect(page.getByText("まだありません").elements()).toHaveLength(8);
  });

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
  const quota = () =>
    Response.json(
      {
        error: "오늘 남은 그림은 2장이라 8장을 그릴 수 없습니다(하루 40장). 내일 다시 와 주세요.",
        code: "quota_exceeded",
        params: { limit: 40, left: 2, need: 8 },
      },
      { status: 429 },
    );

  it("코드가 있으면 지금 언어의 문구로 옮긴다", async () => {
    const error = await apiErrorOf(quota(), "세트를 만들지 못했습니다.");
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("quota_exceeded");
    expect(tError(error, "ai.fail.create")).toBe(
      "오늘 남은 그림은 2장이라 8장을 그릴 수 없습니다(하루 40장). 내일 다시 와 주세요.",
    );
    await setLocale("en");
    expect(tError(error, "ai.fail.create")).toBe(
      "You have 2 pictures left today, but this needs 8 (daily limit 40). Please come back tomorrow.",
    );
    await setLocale("ja");
    expect(tError(error, "ai.fail.create")).toBe(
      "今日の残りは2枚のため、8枚は描けません（1日40枚まで）。明日またお越しください。",
    );
  });

  it("숫자 자리는 그 언어의 자릿수 표기로 넣는다", async () => {
    await setLocale("en");
    const error = new ApiError("내용은 2,000자까지입니다.", 400, "body_too_long", { max: 2000 });
    expect(tError(error, "suggest.sendFailed")).toBe("Feedback can be up to 2,000 characters.");
  });

  it("코드가 없으면 받은 글, 글도 없으면 기본 문구다", async () => {
    await setLocale("en");
    const plain = await apiErrorOf(
      new Response("oops", { status: 500 }),
      "Could not make the set.",
    );
    expect(plain.code).toBeNull();
    expect(tError(plain, "ai.fail.create")).toBe("Could not make the set. (500)");
    const unknown = await apiErrorOf(
      Response.json({ error: "모르는 오류", code: "nope" }, { status: 400 }),
      "x",
    );
    expect(tError(unknown, "ai.fail.create")).toBe("모르는 오류");
    expect(tError(null, "ai.fail.create")).toBe("Could not make the set.");
  });
});
