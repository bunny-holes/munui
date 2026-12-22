import { svgBox } from "#lib/entities/icon-set/index.js";
import { setLocale, t } from "#lib/shared/i18n/index.js";
import type { Size } from "./slide-layout.js";
import { slideLink, type Placement } from "./slide-link.svelte.js";

/**
 * 작업창이 열린 곳. PowerPoint 안이면 넣고, 밖(브라우저)이면 복사만 한다.
 * trial은 소개 페이지의 체험하기에 끼운 작업창(/pane?try)이다. 넣으면 소개 페이지의 체험 슬라이드로 보낸다.
 */
export type HostState = "connecting" | "powerpoint" | "outside" | "trial";

/** 체험 작업창이 소개 페이지에 보내는 메시지. */
export type TrialInsert =
  | { type: "munui:insert"; svg: string }
  /** 사진은 화면에 보이는 그림을 그대로 쓴다. scale은 슬라이드 대비 크기(%)다. */
  | { type: "munui:photo"; src: string; scale: number };

/** 복사 아이콘을 체크로 바꿔 두는 시간(ms). */
const COPIED_MS = 1200;

/** 선택 자리에 쓴다. */
const write = (data: string, coercionType: Office.CoercionType, size: Size): Promise<void> =>
  new Promise((resolve, reject) => {
    Office.context.document.setSelectedDataAsync(
      data,
      { coercionType, imageWidth: size.width, imageHeight: size.height },
      (result) => {
        if (result.status === Office.AsyncResultStatus.Succeeded) resolve();
        else reject(new Error(result.error.message));
      },
    );
  });

/** Office.js로 PowerPoint와 잇는다. 연결은 `connect`에서 하고, 실패만 `error`로 알린다. */
export class OfficeHost {
  state = $state<HostState>("connecting");
  error = $state<string | null>(null);
  busy = $state(false);
  /** 방금 복사했으면 잠깐 true. */
  copied = $state(false);
  #copiedTimer: ReturnType<typeof setTimeout> | undefined;

  readonly canInsert = $derived(this.state === "powerpoint" || this.state === "trial");

  connect = (): void => {
    if (new URLSearchParams(location.search).has("try") && window.parent !== window) {
      this.state = "trial";
      return;
    }
    if (typeof Office === "undefined") {
      this.state = "outside";
      return;
    }
    void Office.onReady((info) => {
      // 화면과 검색어는 Office 표시 언어를 따른다. 브라우저 언어와 다를 수 있다.
      const language = Office.context?.displayLanguage;
      if (language) void setLocale(language);
      const supported =
        info.host === Office.HostType.PowerPoint &&
        Office.context.requirements.isSetSupported("ImageCoercion", "1.2");
      this.state = supported ? "powerpoint" : "outside";
      if (supported) slideLink.watch();
    });
  };

  /**
   * 지금 슬라이드에 SVG를 넣는다. 자리(`box`)가 없으면 SVG가 말하는 크기(pt)로 PowerPoint가 정한 자리에 들어간다. 새 도형을
   * 찾아 설명과 꼬리표까지 달았으면 그 id를 돌려준다.
   */
  insert = async (svg: string, placement: Placement = { alt: "" }): Promise<string | null> => {
    if (this.state === "trial") {
      window.parent.postMessage(
        { type: "munui:insert", svg } satisfies TrialInsert,
        location.origin,
      );
      return null;
    }
    return this.#work(() =>
      slideLink.place(
        () => write(svg, Office.CoercionType.XmlSvg, placement.box ?? svgBox(svg)),
        placement,
      ),
    );
  };

  /** 체험 슬라이드에 사진을 보낸다. 체험 작업창이 아니면 false이고 아무것도 하지 않는다. */
  showPhoto = (src: string, scale: number): boolean => {
    if (this.state !== "trial") return false;
    window.parent.postMessage(
      { type: "munui:photo", src, scale } satisfies TrialInsert,
      location.origin,
    );
    return true;
  };

  /** 지금 슬라이드에 그림(JPEG나 PNG의 base64, 머리 없이)을 정한 크기(pt)로 넣는다. */
  insertImage = async (
    base64: string,
    size: Size,
    placement: Placement = { alt: "" },
  ): Promise<string | null> => {
    if (this.state !== "powerpoint") return null;
    return this.#work(() =>
      slideLink.place(() => write(base64, Office.CoercionType.Image, size), placement),
    );
  };

  /** 고른 도형의 속을 그림으로 채운다. */
  fillShape = async (id: string, base64: string): Promise<boolean> =>
    (await this.#work(() => slideLink.fill(id, base64).then(() => true))) ?? false;

  removeShape = async (id: string): Promise<boolean> =>
    (await this.#work(() => slideLink.remove(id).then(() => true))) ?? false;

  /** 넣는 동안 바쁘다고 알리고, 실패하면 까닭을 남긴다. */
  async #work<T>(task: () => Promise<T>): Promise<T | null> {
    this.busy = true;
    this.error = null;
    try {
      return await task();
    } catch (error) {
      this.error = t("error.insert", { reason: String(error) });
      return null;
    } finally {
      this.busy = false;
    }
  }

  /** PNG 그림을 클립보드에 복사한다. 받는 중인 그림도 된다. 붙여 넣으면 그림으로 들어간다. */
  copyPng = async (png: Promise<Blob>): Promise<void> => {
    this.error = null;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      this.#copiedNow();
    } catch (error) {
      this.error = t("error.copy", { reason: String(error) });
    }
  };

  #copiedNow(): void {
    this.copied = true;
    clearTimeout(this.#copiedTimer);
    this.#copiedTimer = setTimeout(() => (this.copied = false), COPIED_MS);
  }

  copy = async (svg: string): Promise<void> => {
    this.error = null;
    try {
      await navigator.clipboard.writeText(svg);
      this.#copiedNow();
    } catch (error) {
      this.error = t("error.copy", { reason: String(error) });
    }
  };
}
