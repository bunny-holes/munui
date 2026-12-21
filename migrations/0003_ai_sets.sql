-- AI 아이콘 세트. 그림은 R2(AI_ICONS)의 sets/<id>/ 아래에 두고, 여기는 세트 정보만 둔다. 공유 주소(/s/<id>)를 아는
-- 사람은 누구나 본다. owner는 만든 작업창 열쇠의 SHA-256이고, ready는 다듬은 그림이 올라온 칸(비트)이다.
-- hidden은 신고가 쌓이거나 운영자가 내린 세트다.
CREATE TABLE ai_sets (
  id TEXT PRIMARY KEY CHECK (length(id) = 12),
  topic TEXT NOT NULL CHECK (length(topic) BETWEEN 1 AND 40),
  style TEXT NOT NULL CHECK (style IN ('glyph', 'color')),
  names TEXT NOT NULL,
  subjects TEXT NOT NULL,
  seed INTEGER NOT NULL,
  owner TEXT NOT NULL CHECK (length(owner) = 64),
  ready INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
) STRICT;

-- 공유 세트 신고. reporter는 그날의 IP 해시라 한 사람이 같은 세트를 여러 번 신고해도 하나로 센다. IP 원문은 두지 않는다.
CREATE TABLE ai_reports (
  set_id TEXT NOT NULL REFERENCES ai_sets (id),
  reporter TEXT NOT NULL CHECK (length(reporter) = 64),
  reason TEXT CHECK (reason IS NULL OR length(reason) <= 200),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (set_id, reporter)
) STRICT;

-- 하루(UTC) 만든 세트 수. who는 그날의 IP 해시이고 '*'는 서비스 전체다. 이틀 지난 줄은 지운다.
CREATE TABLE ai_usage (
  day TEXT NOT NULL,
  who TEXT NOT NULL,
  sets INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, who)
) STRICT, WITHOUT ROWID;
