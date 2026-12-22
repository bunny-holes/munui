/** 글자 수 한도. 화면의 maxlength와 Worker의 검사, D1의 CHECK가 같은 값을 쓴다. */
export const suggestionLimits = { body: 2000, name: 40 } as const;

/** 한 번에 받는 공개 건의 수. */
export const suggestionPageSize = 20;

/** 작업창 열쇠를 싣는 요청 헤더. */
export const clientHeader = "X-Munui-Client";

/** 작업창 열쇠의 모양: crypto.randomUUID()가 만드는 것. 다른 값은 열쇠로 보지 않는다. */
export function isClientKey(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)
  );
}

/** 한 번에 돌려주는 내 건의 수. */
export const mySuggestionLimit = 50;
