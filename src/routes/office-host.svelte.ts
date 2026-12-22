import { svgBox } from "#lib/entities/icon-set/index.js";
import { setLocale, t } from "#lib/shared/i18n/index.js";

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
    });
  };

  /** 지금 슬라이드의 선택 자리에 SVG를 넣는다. 크기는 SVG가 말하는 크기(pt)다: 아이콘은 늘 48pt, 배경은 그 둘레. */
  insert = async (svg: string): Promise<void> => {
    if (this.state === "trial") {
      window.parent.postMessage(
        { type: "munui:insert", svg } satisfies TrialInsert,
        location.origin,
      );
      return;
    }
    this.busy = true;
    this.error = null;
    try {
      await new Promise<void>((resolve, reject) => {
        Office.context.document.setSelectedDataAsync(
          svg,
          {
            coercionType: Office.CoercionType.XmlSvg,
            imageWidth: svgBox(svg).width,
            imageHeight: svgBox(svg).height,
          },
          (result) => {
            if (result.status === Office.AsyncResultStatus.Succeeded) resolve();
            else reject(new Error(result.error.message));
          },
        );
      });
    } catch (error) {
      this.error = t("error.insert", { reason: String(error) });
    } finally {
      this.busy = false;
    }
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

  /** 지금 슬라이드의 선택 자리에 그림(JPEG나 PNG의 base64, 머리 없이)을 정한 크기(pt)로 넣는다. */
  insertImage = async (base64: string, size: { width: number; height: number }): Promise<void> => {
    if (this.state !== "powerpoint") return;
    this.busy = true;
    this.error = null;
    try {
      await new Promise<void>((resolve, reject) => {
        Office.context.document.setSelectedDataAsync(
          base64,
          {
            coercionType: Office.CoercionType.Image,
            imageWidth: size.width,
            imageHeight: size.height,
          },
          (result) => {
            if (result.status === Office.AsyncResultStatus.Succeeded) resolve();
            else reject(new Error(result.error.message));
          },
        );
      });
    } catch (error) {
      this.error = t("error.insert", { reason: String(error) });
    } finally {
      this.busy = false;
    }
  };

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
