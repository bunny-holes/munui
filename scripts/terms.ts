// 아이콘마다 한 언어의 검색어(그 말의 이름, 비슷한 말, 모양, 쓰이는 뜻)를 로컬 Ollama 모델로 한 번 만들어
// `scripts/sources/material-symbols.<언어>.json`에 적는다. 검색할 때마다 모델을 부르면 비싸고 검색어도 밖으로 나가므로
// 미리 만들어 저장소에 두고, `vp run sets`가 언어별 파일(static/sets/terms/<언어>/)로 내고 다른 세트에도 빌려 준다.
// 이미 만든 아이콘은 건너뛰고 묶음마다 저장하니, 끊겨도 다시 돌리면 이어서 만든다. 새 아이콘이 생겼을 때도 다시 돌린다.
//
//   vpx scripts/terms.ts ja                    # 일본어: 빠진 아이콘을 모두 만든다
//   vpx scripts/terms.ts ja --limit=100        # 시범: 인기 순 앞 100개만
//   vpx scripts/terms.ts --all                 # Office 표시 언어 전부를 차례로(영어 빼고). 며칠 걸린다
//   vpx scripts/terms.ts --all --parallel=4 --model=qwen4:32b
//
// 설정은 명령 인자(--이름=값)나 환경 변수로 준다. 셸마다 환경 변수 쓰는 법이 달라(Windows PowerShell은 `$env:X=...`)
// 인자를 권한다. 인자가 환경 변수보다 앞선다.
//
//   --model    TERMS_MODEL     Ollama 모델 이름. 기본 gemma4:26b(견줘 본 모델 중 검색어가 가장 좋았다)
//   --url      OLLAMA_URL      Ollama 주소. 기본 http://127.0.0.1:11434
//   --parallel TERMS_PARALLEL  동시에 보내는 묶음 수. 기본 1. Ollama의 OLLAMA_NUM_PARALLEL도 그만큼 올린다
//   --batch    TERMS_BATCH     한 번에 묻는 아이콘 수. 기본 20
//   --limit    TERMS_LIMIT     언어마다 이번에 만들 아이콘 수(인기 순). 기본 전부. KO_LIMIT도 받는다
//
// 먼저 `vp run sets`로 static/sets/material-symbols.json을 만들어 둔다. Ollama는 /api/generate를 think:false로
// 부른다. format:"json"은 쓰지 않는다: gemma4:26b가 그 옵션이면 아랍어에서 빈 답을 낸다. 대신 답의 ```json 울타리를
// 벗겨 읽고, 빈 답이거나 읽지 못하면 한 번 다시 묻는다.
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { IconCatalog, IconEntry } from "../src/lib/entities/icon-set/index.js";
import { languageOf, languages } from "../src/lib/shared/i18n/lib/locale.util.ts";

const argv = process.argv.slice(2);
/** `--name=value`나 `--name value`. 없으면 환경 변수, 그것도 없으면 기본값. */
function option(name: string, env: string[], fallback: string): string {
  const at = argv.findIndex((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`));
  if (at >= 0)
    return argv[at].includes("=") ? argv[at].slice(name.length + 3) : (argv[at + 1] ?? "");
  for (const key of env) if (process.env[key]) return process.env[key]!;
  return fallback;
}

const model = option("model", ["TERMS_MODEL"], "gemma4:26b");
const ollama = option("url", ["OLLAMA_URL"], "http://127.0.0.1:11434").replace(/\/+$/, "");
const parallel = Math.max(1, Number(option("parallel", ["TERMS_PARALLEL"], "1")) || 1);
const batchSize = Math.max(1, Number(option("batch", ["TERMS_BATCH"], "20")) || 20);
const limit = Number(option("limit", ["TERMS_LIMIT", "KO_LIMIT"], "")) || Number.POSITIVE_INFINITY;

const root = join(import.meta.dirname, "..");
const setId = "material-symbols";
const catalogPath = join(root, "static", "sets", `${setId}.json`);
const outPath = (language: string) => join(root, "scripts", "sources", `${setId}.${language}.json`);

/** 언어마다 그 말을 적는 글자. 다른 글자가 섞인 검색어는 버린다. 없는 언어는 라틴 글자다. */
const scripts: Record<string, RegExp> = {
  ko: /\p{scx=Hangul}/u,
  ja: /[\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Han}]/u,
  "zh-hans": /\p{scx=Han}/u,
  "zh-hant": /\p{scx=Han}/u,
  ar: /\p{scx=Arabic}/u,
  he: /\p{scx=Hebrew}/u,
  th: /\p{scx=Thai}/u,
  hi: /\p{scx=Devanagari}/u,
  el: /\p{scx=Greek}/u,
  ru: /\p{scx=Cyrillic}/u,
  uk: /\p{scx=Cyrillic}/u,
  bg: /\p{scx=Cyrillic}/u,
  kk: /\p{scx=Cyrillic}/u,
};
const latin = /\p{scx=Latin}/u;

/** 모델에게 알리는 언어 이름: 영어 이름과 그 말로 쓴 이름. Office의 세르비아어는 라틴 글자다. */
function languageName(language: string): string {
  const tag = { "zh-hans": "zh-Hans", "zh-hant": "zh-Hant", sr: "sr-Latn" }[language] ?? language;
  const english = new Intl.DisplayNames(["en"], { type: "language" }).of(tag) ?? language;
  const native = new Intl.DisplayNames([tag], { type: "language" }).of(tag) ?? language;
  return english === native ? english : `${english} (${native})`;
}

function prompt(language: string, batch: readonly IconEntry[]): string {
  const name = languageName(language);
  const script = scripts[language] ? "its own script" : "the Latin alphabet with its usual accents";
  const lines = batch.map(
    (icon) => `${icon.name} | ${icon.category} | ${icon.tags.slice(0, 12).join(", ")}`,
  );
  return [
    `You write search keywords for an icon picker in PowerPoint, for people who speak ${name}.`,
    "Each line below is `icon name | category | English tags`.",
    `For every icon, give 5 to 10 short ${name} keywords that a ${name} speaker would type to find it:`,
    `the usual ${name} name, synonyms, what it looks like, and what it is used for.`,
    `Rules: write only in ${name}, in ${script}. No English words and no romanization.`,
    `Write well-known loanwords the way ${name} writes them. Use nouns or short noun phrases, no sentences.`,
    "Answer with one JSON object only: keys are the icon names exactly as given, values are arrays of strings.",
    "",
    ...lines,
  ].join("\n");
}

async function generate(text: string): Promise<string> {
  const response = await fetch(`${ollama}/api/generate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      prompt: text,
      think: false,
      stream: false,
      options: { temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(15 * 60 * 1000),
  });
  if (!response.ok) throw new Error(`Ollama ${response.status}: ${await response.text()}`);
  return ((await response.json()) as { response: string }).response;
}

/**
 * 모델이 낸 검색어를 다듬는다: 앞뒤 따옴표와 문장 부호를 떼고, 그 언어의 글자가 아닌 글자(영어, 로마자, 다른 나라
 * 글자)가 든 것과 너무 긴 것을 버리고, 영어 이름·태그와 같은 것과 겹친 것을 뺀다. 열둘까지 둔다.
 */
export function cleanTerms(language: string, icon: IconEntry, raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const own = scripts[language] ?? latin;
  const english = new Set(
    [icon.name.replaceAll("_", " "), ...icon.tags].map((tag) => tag.toLowerCase()),
  );
  const seen = new Set<string>();
  const terms: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const term = item
      .normalize("NFKC")
      .replace(/\s+/g, " ")
      .replace(
        /^[\s"'“”‘’「」『』()（）.,、。:;!?·-]+|[\s"'“”‘’「」『』()（）.,、。:;!?·-]+$/g,
        "",
      );
    if (term === "" || term.length > 30) continue;
    const letters = Array.from(term.matchAll(/\p{L}/gu), ([char]) => char);
    if (letters.length === 0 || !letters.every((char) => own.test(char))) continue;
    const key = term.toLowerCase();
    if (english.has(key) || seen.has(key)) continue;
    seen.add(key);
    terms.push(term);
  }
  return terms.slice(0, 12);
}

/** 모델의 답에서 JSON 객체를 꺼낸다. ```json 울타리와 앞뒤 말은 벗긴다. 비었거나 읽지 못하면 던진다. */
export function parseAnswer(answer: string): Record<string, unknown> {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(answer)?.[1] ?? answer;
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error(`JSON이 없는 답: ${answer.slice(0, 200)}`);
  const parsed: unknown = JSON.parse(fenced.slice(start, end + 1));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    throw new Error("객체가 아닌 답");
  return parsed as Record<string, unknown>;
}

const duration = (seconds: number) =>
  seconds < 90
    ? `${Math.round(seconds)}초`
    : seconds < 5400
      ? `${Math.round(seconds / 60)}분`
      : `${(seconds / 3600).toFixed(1)}시간`;

async function run(language: string, icons: readonly IconEntry[], label: string): Promise<void> {
  const path = outPath(language);
  const existing: Record<string, string[]> = JSON.parse(
    await readFile(path, "utf8").catch(() => "{}"),
  );
  /** 이름이 `constructor` 같은 아이콘이 물려받은 속성을 집지 않게 제 속성만 본다. */
  const has = (name: string) => Object.hasOwn(existing, name) && existing[name].length > 0;
  const missingBefore = icons.filter((icon) => !has(icon.name));
  const todo = missingBefore.slice(0, limit);
  console.log(
    `${label} ${language}: 전체 ${icons.length}개 중 ${icons.length - missingBefore.length}개는 이미 있고 ${todo.length}개를 만든다`,
  );
  if (todo.length === 0) return;

  const batches: IconEntry[][] = [];
  for (let at = 0; at < todo.length; at += batchSize) batches.push(todo.slice(at, at + batchSize));

  /** 여러 묶음이 함께 끝나도 파일을 한 번에 하나씩 쓴다. 임시 파일에 쓰고 바꿔 끼워 반쯤 쓴 파일이 남지 않게 한다. */
  let saving = Promise.resolve();
  const save = () =>
    (saving = saving.then(async () => {
      const sorted = Object.fromEntries(
        Object.entries(existing).sort(([a], [b]) => a.localeCompare(b)),
      );
      await writeFile(`${path}.tmp`, `${JSON.stringify(sorted)}\n`);
      await rename(`${path}.tmp`, path);
    }));

  const started = Date.now();
  let done = 0;
  let made = 0;
  async function work(batch: IconEntry[], number: number): Promise<void> {
    // 빈 답이나 읽지 못한 답이면 한 번 다시 묻는다.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const answer = parseAnswer(await generate(prompt(language, batch)));
        for (const icon of batch) {
          const terms = cleanTerms(
            language,
            icon,
            Object.hasOwn(answer, icon.name) ? answer[icon.name] : undefined,
          );
          if (terms.length > 0) {
            existing[icon.name] = terms;
            made += 1;
          }
        }
        break;
      } catch (error) {
        if (attempt === 2) console.error(`  묶음 ${number}: 두 번 실패 ${String(error)}`);
      }
    }
    done += batch.length;
    // 묶음마다 저장해 중간에 멈춰도 다시 돌리면 이어서 만든다.
    await save();
    const seconds = (Date.now() - started) / 1000;
    const rate = done / seconds;
    console.log(
      `  ${label} ${language} ${done}/${todo.length} (${((done / todo.length) * 100).toFixed(1)}%) · ${rate.toFixed(2)}개/초 · 남은 시간 약 ${duration((todo.length - done) / rate)}`,
    );
  }

  const queue = batches.map((batch, index) => () => work(batch, index + 1));
  await Promise.all(
    Array.from({ length: Math.min(parallel, queue.length) }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) await job();
    }),
  );
  await saving;
  const missing = icons.filter((icon) => !has(icon.name)).length;
  console.log(
    `${label} ${language}: ${made}개 만듦, ${duration((Date.now() - started) / 1000)} 걸림, 아직 빠진 아이콘 ${missing}개`,
  );
}

if (import.meta.main) {
  const all = argv.includes("--all");
  const asked = argv.filter((arg, at) => !arg.startsWith("--") && !argv[at - 1]?.match(/^--\w+$/));
  const targets = all
    ? languages.filter((language) => language !== "en")
    : asked.map((language) => languageOf(language));
  if (targets.length === 0) {
    console.error("언어를 주세요. 예: vpx scripts/terms.ts ja, 또는 --all");
    process.exit(1);
  }
  const unknown = targets.filter((language) => !languages.includes(language));
  if (unknown.length > 0) {
    console.error(
      `Office 표시 언어가 아니다: ${unknown.join(", ")}\n쓸 수 있는 말: ${languages.join(", ")}`,
    );
    process.exit(1);
  }
  const catalog = JSON.parse(await readFile(catalogPath, "utf8")) as IconCatalog;
  console.log(
    `모델 ${model} · ${ollama} · 동시 ${parallel} · 묶음 ${batchSize}개${Number.isFinite(limit) ? ` · 언어마다 ${limit}개까지` : ""}`,
  );
  const started = Date.now();
  for (const [at, language] of targets.entries()) {
    await run(language, catalog.icons, `[${at + 1}/${targets.length}]`);
    if (targets.length > 1) {
      const seconds = (Date.now() - started) / 1000;
      const left = (seconds / (at + 1)) * (targets.length - at - 1);
      console.log(
        `언어 ${at + 1}/${targets.length} 끝 · 지난 시간 ${duration(seconds)} · 남은 언어 약 ${duration(left)}`,
      );
    }
  }
}
