// 공유 AI 세트(/s/<id>). 배포에서는 Worker가 /s/<id>에 미리 그린 이 쪽(/s)을 주고, 화면이 주소에서 id를 읽는다.
export const prerender = true;
export const entries = () => [{ id: undefined }];
