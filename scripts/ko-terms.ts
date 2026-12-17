// 아이콘마다 한글 검색어(우리말 이름, 비슷한 말, 쓰이는 뜻)를 GPT-6-Luna로 한 번 만들어 `scripts/sources/<세트>.ko.json`에
// 적는다. 검색할 때마다 모델을 부르면 아이콘 목록 전체를 맥락으로 넣어야 해 비싸고 검색어도 밖으로 나가므로, 미리 만들어
// 저장소에 두고 `vp run sets`가 목록에 합친다. 이미 있는 아이콘은 건너뛰니 새 아이콘이 생겼을 때 다시 돌리면 된다.
//
//   vpx scripts/ko-terms.ts              # 빠진 아이콘만 만든다
//   CODEX_HOME=<계정 홈> vpx scripts/ko-terms.ts
//
// Codex CLI(`codex exec`)로 부르므로 Codex에 로그인한 계정이 있어야 한다.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { IconCatalog } from "../src/lib/entities/icon-set/index.js";

const model = "gpt-6-luna";
const batchSize = 150;
const parallel = 4;

const root = join(import.meta.dirname, "..");
const catalogPath = join(root, "static", "sets", "material-symbols.json");
const outPath = join(root, "scripts", "sources", "material-symbols.ko.json");

const catalog = JSON.parse(await readFile(catalogPath, "utf8")) as IconCatalog;
const existing: Record<string, string[]> = JSON.parse(
  await readFile(outPath, "utf8").catch(() => "{}"),
);
/** 시험 삼아 몇 개만 만들 때 `KO_LIMIT=20`. */
const limit = Number(process.env.KO_LIMIT ?? Number.POSITIVE_INFINITY);
const todo = catalog.icons.filter((icon) => !existing[icon.name]?.length).slice(0, limit);
console.log(`한글 검색어: 전체 ${catalog.icons.length}개 중 ${todo.length}개를 만든다`);

const batches: (typeof todo)[] = [];
for (let index = 0; index < todo.length; index += batchSize) {
  batches.push(todo.slice(index, index + batchSize));
}

function prompt(batch: typeof todo): string {
  const lines = batch.map(
    (icon) => `${icon.name} | ${icon.category} | ${icon.tags.slice(0, 12).join(", ")}`,
  );
  return [
    "PowerPoint 아이콘 검색용 한글 검색어를 만든다. 아래 줄마다 `이름 | 분류 | 영어 태그`가 있다.",
    "아이콘마다 한국 사람이 이 아이콘을 찾을 때 칠 만한 한글 낱말을 6~12개 만든다.",
    "- 우리말 이름(예: home → 집, 홈), 비슷한 말, 모양(예: 돋보기), 쓰이는 뜻과 상황(예: 검색, 찾기)을 섞는다.",
    "- 낱말은 짧은 명사나 명사형(예: 저장, 내려받기)으로, 조사와 문장은 쓰지 않는다. 영어와 로마자는 쓰지 않는다.",
    "- 널리 쓰는 외래어(예: 와이파이, 블루투스, 홈)는 한글로 적는다.",
    "답은 JSON 객체 하나만 낸다. 키는 아이콘 이름 그대로, 값은 한글 낱말 배열이다. 설명이나 코드 블록 표시는 붙이지 않는다.",
    "",
    ...lines,
  ].join("\n");
}

async function runCodex(text: string, dir: string): Promise<string> {
  const last = join(dir, "last.txt");
  await new Promise<void>((resolve, reject) => {
    const child = spawn(
      "codex",
      [
        "exec",
        "-m",
        model,
        "-c",
        'model_reasoning_effort="low"',
        "-s",
        "read-only",
        "--skip-git-repo-check",
        "-C",
        dir,
        "-o",
        last,
        "-",
      ],
      { stdio: ["pipe", "ignore", "pipe"], shell: process.platform === "win32" },
    );
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString()));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`codex ${code}: ${stderr.slice(-500)}`)),
    );
    child.stdin.end(text);
  });
  return readFile(last, "utf8");
}

function parseAnswer(answer: string): Record<string, string[]> {
  const json = answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1);
  return JSON.parse(json) as Record<string, string[]>;
}

const hangul = /[가-힣]/;
let done = 0;
/** 여러 묶음이 함께 끝나도 파일을 한 번에 하나씩 쓴다. */
let saving = Promise.resolve();
function save(): Promise<void> {
  saving = saving.then(async () => {
    const sorted = Object.fromEntries(
      Object.entries(existing).sort(([a], [b]) => a.localeCompare(b)),
    );
    await writeFile(outPath, `${JSON.stringify(sorted)}\n`);
  });
  return saving;
}
async function work(batch: typeof todo, number: number): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), "munui-ko-"));
  try {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const answer = parseAnswer(await runCodex(prompt(batch), dir));
        for (const icon of batch) {
          const terms = (answer[icon.name] ?? [])
            .map((term) => String(term).trim())
            .filter((term) => hangul.test(term));
          if (terms.length > 0) existing[icon.name] = [...new Set(terms)];
        }
        break;
      } catch (error) {
        if (attempt === 3) console.error(`묶음 ${number}: 세 번 실패 ${String(error)}`);
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  done += batch.length;
  // 묶음마다 저장해 중간에 멈춰도 다시 돌리면 이어서 만든다.
  await save();
  console.log(`묶음 ${number}/${batches.length} 끝 (${done}/${todo.length})`);
}

const queue = batches.map((batch, index) => () => work(batch, index + 1));
await Promise.all(
  Array.from({ length: parallel }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await job();
  }),
);
const missing = catalog.icons.filter((icon) => !existing[icon.name]?.length).length;
console.log(`한글 검색어: 빠진 아이콘 ${missing}개`);
