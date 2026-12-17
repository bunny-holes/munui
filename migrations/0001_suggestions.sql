-- 건의. 공개(public)는 건의 페이지의 목록에 보이고, 비공개(private)는 운영자만 D1에서 읽는다.
-- 답(answer)은 운영자가 적고, 공개 건의라면 목록에서 건의 아래에 보인다. IP 같은 보낸 사람의 정보는 두지 않는다.
CREATE TABLE suggestions (
  id INTEGER PRIMARY KEY,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  name TEXT CHECK (name IS NULL OR length(name) BETWEEN 1 AND 40),
  visibility TEXT NOT NULL CHECK (visibility IN ('public', 'private')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  answer TEXT,
  answered_at TEXT
) STRICT;

CREATE INDEX suggestions_by_visibility ON suggestions (visibility, id);
