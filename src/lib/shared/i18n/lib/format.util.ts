/** 메시지 한 줄. `{이름}` 자리에 값을 넣는다. */
export type Params = Record<string, string | number>;

/** `{이름}` 자리를 값으로 바꾼다. 값이 없는 자리는 그대로 둔다. */
export function format(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : whole,
  );
}

/**
 * 메시지를 `{이름}` 자리 앞뒤로 나눈다. 그 자리만 굵게 하는 것처럼 화면이 따로 그릴 때 쓴다. 말의 차례가 언어마다
 * 달라도 자리만 맞으면 된다. 자리가 없으면 뒤는 빈 글이다.
 */
export function splitAt(template: string, name: string, params: Params = {}): [string, string] {
  const at = template.indexOf(`{${name}}`);
  if (at < 0) return [format(template, params), ""];
  return [
    format(template.slice(0, at), params),
    format(template.slice(at + name.length + 2), params),
  ];
}
