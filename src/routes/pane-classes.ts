// 작업창의 각진 칸. Skeleton의 단추(btn, btn-icon)를 여백 없이 줄에 꽉 채워 쓴다.

/** 초점 테두리. 칸이 서로 붙어 있어 안쪽에 그린다. */
export const focus = "-outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";

/** 심볼 하나를 담는 칸. 너비는 쓰는 쪽이 정한다. */
export const cell = `btn-icon h-auto rounded-none p-0 hover:bg-accent-hover hover:filter-none! ${focus}`;

/** 글과 심볼을 양 끝에 두는 한 줄 단추. */
export const row = `btn w-full justify-between rounded-none px-3 py-0 text-sm hover:bg-accent-hover hover:filter-none! ${focus}`;

/** 넣기처럼 그 자리의 주된 단추. */
export const primary =
  "btn rounded-none preset-filled-primary-600-400 text-sm font-semibold outline-offset-[-4px] focus-visible:outline-2 focus-visible:outline-on-tone disabled:bg-surface-100-900 disabled:text-surface-500 disabled:opacity-100";

/** 누를 수 없을 때의 칸. */
export const idle = "disabled:bg-surface-100-900 disabled:text-surface-500 disabled:opacity-100";
