import { read, write } from "#lib/shared/storage/index.js";

const key = "munui.visits";
/** Cloudflare Web Analytics의 munui.xiyo.dev. 페이지에 드러나는 번호라 비밀이 아니다. */
const site = { host: "munui.xiyo.dev", token: "d3d7c330156e4f4799f267d61b894d39" };

/** 세는 스크립트를 싣는다. 개발 서버와 미리 보기 사이트의 방문은 세지 않는다. */
function loadBeacon(): boolean {
  if (location.hostname !== site.host) return false;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.dataset.cfBeacon = JSON.stringify({ token: site.token });
  document.head.append(script);
  return true;
}

/**
 * 방문 통계의 동의. 허용한 사람에게만 세는 스크립트를 싣는다. 고른 것은 이 브라우저에만 남는다. Cloudflare가 스크립트를 저절로
 * 끼워 넣는 것은 Configuration Rule(`munui: no RUM`)로 꺼 두었다. 켜지면 동의 전에도 세게 된다.
 */
export class VisitCount {
  /** 고르기 전에는 null. */
  choice = $state<"yes" | "no" | null>(null);
  /** 물어볼 때인지. 저장소를 읽기 전에는 묻지 않는다. */
  asking = $state(false);
  #counting = false;
  readonly #load: () => boolean;
  readonly #reload: () => void;

  constructor(load = loadBeacon, reload = () => location.reload()) {
    this.#load = load;
    this.#reload = reload;
  }

  /** 앞서 고른 것을 따른다. 브라우저가 추적을 거부한다고 알리면(Global Privacy Control) 묻지 않고 세지 않는다. */
  start = (): void => {
    const kept = read(key);
    const refused = (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
    this.choice = kept === "yes" || kept === "no" ? kept : refused ? "no" : null;
    this.asking = this.choice === null;
    this.#follow();
  };

  choose = (choice: "yes" | "no"): void => {
    write(key, choice);
    this.choice = choice;
    this.asking = false;
    this.#follow();
  };

  #follow(): void {
    if (this.choice === "yes") this.#counting ||= this.#load();
    // 이미 실은 스크립트는 뺄 수 없어, 거두면 페이지를 새로 연다.
    else if (this.#counting) this.#reload();
  }
}

export const visitCount = new VisitCount();
