-- AI 한도를 그림 장수로 센다. pictures는 그날 그리기로 잡은 그림 장수다(사람마다, '*'는 서비스 전체). 세트 하나는 8장,
-- 찾기 탭의 AI 안 묶음은 4장, 칸 다시 그리기는 1장이다(worker/ai-quota.ts). 예전의 sets·redraws 열은 더 쓰지 않는다.
ALTER TABLE ai_usage ADD COLUMN pictures INTEGER NOT NULL DEFAULT 0;
