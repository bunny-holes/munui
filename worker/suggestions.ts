// 건의를 D1에 넣고, 공개 건의를 새것부터 내준다. 비공개 건의는 공개 목록에 싣지 않고, 보낸 작업창의 열쇠로
// 부를 때(내 건의)만 그 작업창에 돌려준다. 열쇠는 SHA-256으로만 저장해 저장소가 새도 열쇠를 알 수 없다.
import { Hono } from "hono";
import * as v from "valibot";
import {
  mySuggestionLimit,
  suggestionPageSize,
} from "../src/lib/entities/suggestion/lib/suggestion.util.js";
import type {
  MySuggestion,
  MySuggestionList,
  SentSuggestion,
  Suggestion,
  SuggestionPage,
} from "../src/lib/entities/suggestion/model/types.js";
import { atMost, bodyOf, clientOf, only, refuse, sameOrigin, slowDown, type App } from "./api.js";
import { pageCursor, suggestionInput } from "./schemas.js";

/** 받는 JSON의 크기 한도. 글자 한도(2,000자)를 UTF-8로 담고도 넉넉하다. */
const maxBytes = 16 * 1024;

const mineColumns =
  'id, body, name, created_at AS "createdAt", answer, answered_at AS "answeredAt", visibility';

/** 공개 목록에는 공개 여부를 싣지 않는다. */
const publicOf = (row: MySuggestion): Suggestion =>
  ({ ...row, visibility: undefined }) as Suggestion;

export const suggestions = new Hono<App>()
  .get("/", async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT ${mineColumns} FROM suggestions
       WHERE visibility = 'public' AND (?1 IS NULL OR id < ?1)
       ORDER BY id DESC LIMIT ?2`,
    )
      .bind(v.parse(pageCursor, c.req.query("before") ?? null), suggestionPageSize + 1)
      .run<MySuggestion>();
    const items = results.slice(0, suggestionPageSize).map(publicOf);
    const next = results.length > suggestionPageSize ? items[items.length - 1].id : null;
    return c.json({ items, next } satisfies SuggestionPage);
  })
  .post(
    "/",
    sameOrigin("suggestion_origin"),
    atMost(maxBytes, "suggestion_too_long"),
    async (c) => {
      await slowDown(c, c.env.SUGGEST_LIMIT, "suggestion_too_often");
      const { body, name, visibility } = await bodyOf(c, suggestionInput, "suggestion_unreadable");
      const client = await clientOf(c);
      const row = await c.env.DB.prepare(
        `INSERT INTO suggestions (body, name, visibility, client) VALUES (?1, ?2, ?3, ?4)
         RETURNING ${mineColumns}`,
      )
        .bind(body, name, visibility, client)
        .first<MySuggestion>();
      if (!row) throw refuse(500, "suggestion_not_saved");
      const sent: SentSuggestion = {
        visibility,
        suggestion: visibility === "public" ? publicOf(row) : null,
        mine: client ? row : null,
      };
      return c.json(sent, 201);
    },
  )
  .all("/", only("GET, POST"))
  .get("/mine", async (c) => {
    const client = await clientOf(c);
    if (!client) throw refuse(400, "client_key_missing");
    const { results } = await c.env.DB.prepare(
      `SELECT ${mineColumns} FROM suggestions WHERE client = ?1 ORDER BY id DESC LIMIT ?2`,
    )
      .bind(client, mySuggestionLimit)
      .run<MySuggestion>();
    return c.json({ items: results } satisfies MySuggestionList);
  })
  .all("/mine", only("GET"));
