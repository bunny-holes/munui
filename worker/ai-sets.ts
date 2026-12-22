// AI 아이콘. 두 갈래가 있다.
// - 세트(만들기 탭): 주제 하나로 이름 8개와 그릴 것을 정하고(글 모델 한 번), 세트를 열고(그림 8장 몫), 칸마다 그림
//   제공자로 그린 원본 PNG를 R2에 둔다. 작업창이 원본을 다듬어(단색은 SVG로 따고, 컬러는 흰 바탕을 지워) 올리면 다시
//   검사해 저장하고, 공유 주소로 누구나 본다. 만든 작업창은 칸 하나를 새 seed로, 또는 이름을 바꿔 다시 그린다(1장).
// - 찾기(찾기 탭의 "AI로 그리기"): 검색어 하나로 안 4개를 seed만 바꿔 동시에 그리고, 끝나는 대로 한 줄씩 흘려보낸다
//   (NDJSON). 그림은 서버에 남지 않고 작업창이 다듬어 그 기기에만 둔다.
// 주제·검색어·이름은 먼저 Llama Guard로 거른다. 세트를 만든 작업창은 열쇠(SHA-256)로 알아본다. 한도는 모두 그림
// 장수로 센다(ai-quota.ts).
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { stream } from "hono/streaming";
import {
  aiSetSize,
  aiSketchSize,
  cleanGlyphSvg,
  maxColorBytes,
  pngSize,
} from "../src/lib/entities/ai-set/lib/ai-set.util.js";
import type { AiSet, AiSketchEvent, AiStyle } from "../src/lib/entities/ai-set/model/types.js";
import {
  describeQuery,
  imagePrompt,
  isSafe,
  planSet,
  planSubjects,
  runnerOf,
  type AiRunner,
} from "./ai-models.js";
import { pictureProviderOf, pictureSize } from "./ai-provider.js";
import {
  dayOf,
  giveBack,
  keyOf,
  pictureCosts,
  quotaLeft,
  requesterOf,
  takePictures,
} from "./ai-quota.js";
import {
  atMost,
  bodyOf,
  clientOf,
  only,
  refuse,
  sameOrigin,
  slowDown,
  type App,
  type Ctx,
} from "./api.js";
import { redrawInput, reportInput, setInput, sketchInput } from "./schemas.js";

interface Row {
  id: string;
  topic: string;
  style: AiStyle;
  names: string;
  subjects: string;
  /** 컬러 세트가 칸마다 같이 쓰는 색 셋. 예전 세트는 빈 글이다. */
  palette: string;
  seed: number;
  /** 칸마다 다시 그린 횟수(JSON 수 배열). */
  tries: string;
  owner: string;
  ready: number;
  hidden: number;
  created_at: string;
}

/** 받는 JSON의 크기 한도. 이름 8개와 주제를 UTF-8로 담고도 넉넉하다. */
const maxJsonBytes = 4 * 1024;

/** 다른 IP에서 이만큼 신고가 모이면 세트를 내린다. 운영자는 D1에서 hidden을 되돌릴 수 있다. */
export const hideAfterReports = 3;

const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));
/** Workers AI의 하루 무료분(10,000 neuron)을 다 썼다는 답(4006). 다시 해도 되지 않으므로 오늘 몫이 끝났다고 알린다. */
const codeOf = (cause: unknown) =>
  messageOf(cause).startsWith("4006") ? "service_quota_exceeded" : "ai_busy";
/** AI가 답하지 않음. 까닭은 작업창에 보이지 않으므로 Worker 로그에 남긴다(주제와 검색어는 적지 않는다). */
function busy(cause: unknown) {
  console.error("ai_busy", messageOf(cause));
  const code = codeOf(cause);
  return code === "ai_busy"
    ? refuse(503, code, undefined, { "Retry-After": "30" })
    : refuse(429, code);
}

/** R2 열쇠: 원본 PNG와 다듬은 그림. */
function objectKey(id: string, index: number, kind: "raw" | AiStyle): string {
  if (kind === "raw") return `sets/${id}/raw/${index}.png`;
  return `sets/${id}/${index}.${kind === "glyph" ? "svg" : "png"}`;
}

/** 칸마다 다시 그린 횟수. 읽지 못하면 0이다. */
function triesOf(row: Row): number[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.tries);
  } catch {
    parsed = null;
  }
  return Array.from({ length: aiSetSize }, (_, index) => {
    const value = Array.isArray(parsed) ? Number(parsed[index]) : 0;
    return Number.isInteger(value) && value > 0 ? value : 0;
  });
}

/**
 * 칸의 그림 seed. 처음에는 세트의 seed이고, 다시 그릴 때마다 하나씩 옮긴 seed다. seed가 가깝다고 그림이 닮지는
 * 않지만, 칸과 횟수만 알면 같은 그림을 다시 얻을 수 있다. 세트의 고른 모양은 같은 틀의 프롬프트와 팔레트가 맡는다.
 */
export function cellSeed(seed: number, tries: number): number {
  return (seed + tries) % 2_147_483_647;
}

function toSet(row: Row, client: string | null): AiSet {
  return {
    id: row.id,
    topic: row.topic,
    style: row.style,
    names: JSON.parse(row.names) as string[],
    ready: Array.from({ length: aiSetSize }, (_, index) => (row.ready & (1 << index)) !== 0),
    versions: triesOf(row),
    createdAt: row.created_at,
    mine: client !== null && client === row.owner,
  };
}

/** 세트 id: 숫자와 영문 12자. */
function newId(): string {
  const letters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  return [...crypto.getRandomValues(new Uint8Array(12))]
    .map((byte) => letters[byte % letters.length])
    .join("");
}

function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] % 2_147_483_647;
}

/** base64(머리 없이). 큰 그림도 인자 수 한도에 걸리지 않게 조각으로 옮긴다. */
function base64Of(bytes: Uint8Array): string {
  let text = "";
  for (let start = 0; start < bytes.length; start += 0x8000)
    text += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  return btoa(text);
}

/** 안전 검사와 글 모델을 같이 돌려 기다림을 줄인다. 안전 검사에 걸리면 글 모델의 답은 버린다. */
async function planSafely<Plan>(
  env: Env,
  text: string,
  plan: (ai: AiRunner) => Promise<Plan>,
): Promise<Plan> {
  const ai = runnerOf(env);
  const [safe, planned] = await Promise.all([isSafe(ai, text), plan(ai)]).catch(
    (error: unknown) => {
      throw busy(error);
    },
  );
  if (!safe) throw refuse(422, "ai_unsafe");
  return planned;
}

/** 그림 몫을 가져간다. 모자라면 거절한다. 돌려받은 함수는 그리지 못한 장의 몫을 되돌린다. */
async function take(c: Ctx, count: number) {
  const requester = requesterOf(c.req.raw);
  const quota = await takePictures(c.env, requester, count);
  if (!quota.ok) throw refuse(429, quota.code, quota.params);
  return { left: quota.left, giveBack: (unused = count) => giveBack(c.env, requester, unused) };
}

const tooOften = (c: Ctx) => slowDown(c, c.env.AI_LIMIT, "too_often");

type SetApp = App & { Variables: { row: Row } };

const loadSet = createMiddleware<SetApp>(async (c, next) => {
  const row = await c.env.DB.prepare("SELECT * FROM ai_sets WHERE id = ?1")
    .bind(c.req.param("id"))
    .first<Row>();
  if (!row) throw refuse(404, "set_not_found");
  if (row.hidden) throw refuse(410, "set_hidden");
  c.set("row", row);
  await next();
});

/** 그리기와 다시 그리기, 올리기는 만든 작업창만 한다. */
const ownerOnly = createMiddleware<SetApp>(async (c, next) => {
  if ((await clientOf(c)) !== c.var.row.owner) throw refuse(403, "not_owner");
  await next();
});

/** 칸 하나를 그 칸의 seed로 그린다. */
function drawCell(env: Env, row: Row, tries: number, subject: string): Promise<Uint8Array> {
  return pictureProviderOf(env).draw({
    prompt: imagePrompt(subject, row.style, row.palette),
    seed: cellSeed(row.seed, tries),
    size: pictureSize,
  });
}

const png = { httpMetadata: { contentType: "image/png" } };
const setPath = "/sets/:id{[0-9A-Za-z]{12}}";
const iconPath = `${setPath}/icons/:index{[0-${aiSetSize - 1}]}` as const;

export const aiSets = new Hono<SetApp>()
  .use(sameOrigin("foreign_origin"))

  .get("/quota", async (c) => c.json(await quotaLeft(c.env, requesterOf(c.req.raw))))
  .all("/quota", only("GET"))

  /**
   * 찾기 탭의 "AI로 그리기". 검색어를 거르고 영어 묘사로 옮긴 뒤 seed만 다른 안 4개를 동시에 그린다. 답은
   * NDJSON(`AiSketchEvent` 한 줄씩)이라 작업창은 끝나는 대로 받는다. 그리지 못한 장은 몫을 되돌린다. 그림은 서버에
   * 남기지 않는다.
   */
  .post("/sketches", atMost(maxJsonBytes, "request_too_long"), async (c) => {
    const { query, style } = await bodyOf(c, sketchInput, "request_unreadable");
    await tooOften(c);
    const { subject, palette } = await planSafely(c.env, query, (ai) => describeQuery(ai, query));
    const quota = await take(c, pictureCosts.sketch);
    const provider = pictureProviderOf(c.env);
    const prompt = imagePrompt(subject, style, palette);

    c.header("Content-Type", "application/x-ndjson; charset=utf-8");
    c.header("Cache-Control", "no-store");
    c.header("X-Content-Type-Options", "nosniff");
    return stream(c, async (out) => {
      const send = (event: AiSketchEvent) => out.writeln(JSON.stringify(event));
      await send({ type: "plan", subject, count: aiSketchSize, left: quota.left });
      let failed = 0;
      await Promise.all(
        Array.from({ length: aiSketchSize }, async (_, index) => {
          try {
            const drawn = await provider.draw({ prompt, seed: newSeed(), size: pictureSize });
            await send({ type: "picture", index, png: base64Of(drawn) });
          } catch (error) {
            console.error("ai_busy", messageOf(error));
            failed += 1;
            await send({ type: "failed", index, code: codeOf(error) });
          }
        }),
      );
      await quota.giveBack(failed);
      await send({ type: "done", left: (await quotaLeft(c.env, requesterOf(c.req.raw))).left });
    });
  })
  .all("/sketches", only("POST"))

  /** 주제를 거르고 세트를 정한 뒤 그림 8장 몫을 쓰고 세트를 연다. 그림은 칸마다 따로 그린다. */
  .post("/sets", atMost(maxJsonBytes, "request_too_long"), async (c) => {
    const owner = await clientOf(c);
    if (!owner) throw refuse(400, "client_key_missing");
    const { topic, style } = await bodyOf(c, setInput, "request_unreadable");
    await tooOften(c);
    const plan = await planSafely(c.env, topic, (ai) => planSet(ai, topic));
    const quota = await take(c, pictureCosts.set);
    const row = await c.env.DB.prepare(
      `INSERT INTO ai_sets (id, topic, style, names, subjects, palette, seed, owner)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) RETURNING *`,
    )
      .bind(
        newId(),
        topic,
        style,
        JSON.stringify(plan.names),
        JSON.stringify(plan.subjects),
        plan.palette,
        newSeed(),
        owner,
      )
      .first<Row>()
      .catch(() => null);
    if (!row) {
      await quota.giveBack();
      throw refuse(500, "set_not_saved");
    }
    return c.json(toSet(row, owner), 201);
  })
  .all("/sets", only("POST"))

  .get(setPath, loadSet, async (c) => c.json(toSet(c.var.row, await clientOf(c))))
  .all(setPath, only("GET"))

  /** 신고를 적는다. 그날 같은 IP의 신고는 하나로 센다. */
  .post(`${setPath}/report`, atMost(maxJsonBytes, "request_too_long"), loadSet, async (c) => {
    const { reason } = await bodyOf(c, reportInput, "request_unreadable");
    await tooOften(c);
    const { id } = c.var.row;
    const reporter = await keyOf(c.env, requesterOf(c.req.raw), dayOf(new Date()));
    await c.env.DB.batch([
      c.env.DB.prepare(
        "INSERT OR IGNORE INTO ai_reports (set_id, reporter, reason) VALUES (?1, ?2, ?3)",
      ).bind(id, reporter, reason || null),
      c.env.DB.prepare(
        `UPDATE ai_sets SET hidden = 1
         WHERE id = ?1 AND (SELECT count(*) FROM ai_reports WHERE set_id = ?1) >= ?2`,
      ).bind(id, hideAfterReports),
    ]);
    return c.json({ ok: true }, 201);
  })
  .all(`${setPath}/report`, only("POST"))

  /** 다듬은 그림. 공유 페이지와 작업창이 쓴다. */
  .get(iconPath, loadSet, async (c) => {
    const { row } = c.var;
    const index = Number(c.req.param("index"));
    if (!(row.ready & (1 << index))) throw refuse(404, "icon_not_ready");
    const object = await c.env.AI_ICONS.get(objectKey(row.id, index, row.style));
    if (!object) throw refuse(404, "icon_missing");
    return c.body(object.body, 200, {
      "Content-Type": row.style === "glyph" ? "image/svg+xml" : "image/png",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      // SVG를 주소로 바로 열어도 스크립트가 돌지 않게 한다. 검사로 이미 걸렀지만 한 겹 더 둔다.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    });
  })

  /** 칸 하나를 그려 원본을 R2에 두고 돌려준다. 이미 그렸으면 그것을 준다. */
  .post(iconPath, loadSet, ownerOnly, async (c) => {
    const { row } = c.var;
    const index = Number(c.req.param("index"));
    const key = objectKey(row.id, index, "raw");
    const saved = await c.env.AI_ICONS.get(key);
    if (saved) return c.body(saved.body, 200, { "Content-Type": "image/png" });
    const subject = (JSON.parse(row.subjects) as string[])[index];
    const drawn = await drawCell(c.env, row, triesOf(row)[index], subject).catch(
      (error: unknown) => {
        throw busy(error);
      },
    );
    await c.env.AI_ICONS.put(key, drawn, png);
    return c.body(drawn.slice().buffer, 200, { "Content-Type": "image/png" });
  })

  /** 작업창이 다듬은 그림을 검사해 저장한다. 칸마다 한 번만 받는다. */
  .put(iconPath, atMost(maxColorBytes, "image_too_large"), loadSet, ownerOnly, async (c) => {
    const { row } = c.var;
    const index = Number(c.req.param("index"));
    if (row.ready & (1 << index)) throw refuse(409, "icon_uploaded");
    if (!(await c.env.AI_ICONS.head(objectKey(row.id, index, "raw"))))
      throw refuse(409, "icon_not_drawn");
    const contentType = row.style === "glyph" ? "image/svg+xml" : "image/png";
    if (!c.req.header("Content-Type")?.startsWith(contentType)) throw refuse(415, "image_type");

    let body: string | ArrayBuffer | null;
    if (row.style === "glyph") {
      body = cleanGlyphSvg(await c.req.text());
      if (!body) throw refuse(400, "svg_unreadable");
    } else {
      body = await c.req.arrayBuffer();
      const size = pngSize(new Uint8Array(body));
      if (!size || size.width !== size.height || size.width < 32 || size.width > 1024)
        throw refuse(400, "png_unreadable");
    }
    await c.env.AI_ICONS.put(objectKey(row.id, index, row.style), body, {
      httpMetadata: { contentType },
    });
    await c.env.DB.prepare("UPDATE ai_sets SET ready = ready | ?1 WHERE id = ?2")
      .bind(1 << index, row.id)
      .run();
    return c.body(null, 204);
  })
  .all(iconPath, only("GET, POST, PUT"))

  /**
   * 칸 하나를 새 seed로 다시 그린다. 몸에 `{ name }`을 실으면 칸 이름을 바꾸고 그 이름을 주제 맥락의 묘사로 옮겨
   * 그린다. 그림 1장 몫을 쓰고, 원본을 바꾸고, 칸의 판(`X-Munui-Version`)을 올리고 다 됨 표시를 지운다. 작업창이 받은
   * 원본을 다듬어 다시 올린다. 실패하면 몫을 되돌리고 칸은 그대로 둔다.
   */
  .post(
    `${iconPath}/redraw`,
    atMost(maxJsonBytes, "request_too_long"),
    loadSet,
    ownerOnly,
    async (c) => {
      const { row } = c.var;
      const index = Number(c.req.param("index"));
      const { name } = c.req.header("Content-Type")
        ? await bodyOf(c, redrawInput, "request_unreadable")
        : {};
      const names = JSON.parse(row.names) as string[];
      const subjects = JSON.parse(row.subjects) as string[];
      if (name && name !== names[index]) {
        // 하루 몫이 다시 그리기를 막으므로 분당 제한은 글 모델을 부를 때만 센다.
        await tooOften(c);
        const plan = await planSafely(c.env, `${row.topic}\n${name}`, (ai) =>
          planSubjects(ai, row.topic, [name]),
        );
        names[index] = name;
        subjects[index] = plan.subjects[0];
      }
      const quota = await take(c, pictureCosts.redraw);
      const tries = triesOf(row)[index] + 1;
      const drawn = await drawCell(c.env, row, tries, subjects[index]).catch(
        async (error: unknown) => {
          await quota.giveBack();
          throw busy(error);
        },
      );
      await c.env.AI_ICONS.put(objectKey(row.id, index, "raw"), drawn, png);
      await c.env.DB.prepare(
        `UPDATE ai_sets SET tries = json_set(tries, ?1, ?2), ready = ready & ~?3, names = ?5,
           subjects = ?6
         WHERE id = ?4`,
      )
        .bind(
          `$[${index}]`,
          tries,
          1 << index,
          row.id,
          JSON.stringify(names),
          JSON.stringify(subjects),
        )
        .run();
      return c.body(drawn.slice().buffer, 200, {
        "Content-Type": "image/png",
        "X-Munui-Version": String(tries),
      });
    },
  )
  .all(`${iconPath}/redraw`, only("POST"));
