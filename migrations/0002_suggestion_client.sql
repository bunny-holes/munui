-- 건의를 보낸 작업창(클라이언트). 작업창이 처음 열릴 때 만들어 기억하는 무작위 열쇠의 SHA-256만 둔다.
-- 같은 작업창은 이 열쇠로 자기 건의를 공개·비공개 모두 답과 함께 다시 본다. 열쇠가 없던 예전 건의는 NULL이다.
ALTER TABLE suggestions ADD COLUMN client TEXT CHECK (client IS NULL OR length(client) = 64);

CREATE INDEX suggestions_by_client ON suggestions (client, id);
