-- AI 세트 다듬기. palette는 컬러 세트의 칸마다 같이 쓰는 색 셋(글 모델이 고른 영어 색 이름)이고, 예전 세트는 빈 글이다.
-- tries는 칸마다 다시 그린 횟수(JSON 수 8개)로, 칸의 그림 seed와 그림 주소의 판(?v=)을 바꾼다. ai_usage.redraws는 그날
-- 다시 그린 칸 수다(사람마다, '*'는 서비스 전체).
ALTER TABLE ai_sets ADD COLUMN palette TEXT NOT NULL DEFAULT '';
ALTER TABLE ai_sets ADD COLUMN tries TEXT NOT NULL DEFAULT '[0,0,0,0,0,0,0,0]';
ALTER TABLE ai_usage ADD COLUMN redraws INTEGER NOT NULL DEFAULT 0;
