// 린트(`vp check`)의 TypeScript는 .svelte 파일을 읽지 못해, 불러오는 것이 컴포넌트라는 것만 알린다. 속성까지 보는 것은
// svelte-check(tsconfig.svelte.json)다. 그쪽은 실제 파일을 읽으므로 이 선언을 쓰지 않는다.
declare module "*.svelte" {
  import type { Component } from "svelte";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const component: Component<any, any, any>;
  export default component;
}
