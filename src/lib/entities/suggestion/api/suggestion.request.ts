import { apiErrorOf, t, type MessageKey } from "../../../shared/i18n/index.js";
import { clientHeader } from "../lib/suggestion.util.js";
import type {
  MySuggestionList,
  SentSuggestion,
  SuggestionDraft,
  SuggestionPage,
} from "../model/types.js";

/** 건의를 받고 보내는 Worker 주소. 화면과 같은 곳에 있다. */
export const suggestionsUrl = "/api/suggestions";

/** 실패 응답을 ApiError로. Worker가 준 오류 코드가 있으면 화면이 지금 언어로 옮긴다. */
const failure = (response: Response, fallback: MessageKey) => apiErrorOf(response, t(fallback));

/** 공개 건의를 새것부터 한 쪽 받는다. `before`를 주면 그보다 오래된 쪽이다. */
export async function fetchSuggestions(
  before: number | null = null,
  fetcher: typeof fetch = fetch,
): Promise<SuggestionPage> {
  const url = before === null ? suggestionsUrl : `${suggestionsUrl}?before=${before}`;
  const response = await fetcher(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw await failure(response, "suggestions.loadFailed");
  return (await response.json()) as SuggestionPage;
}

/**
 * 건의를 보낸다. 작업창 열쇠(client)를 주면 그 열쇠로 나중에 "내 건의"에서 다시 본다. 서버가 거절하면 그 까닭을
 * 담은 Error를 던진다.
 */
export async function sendSuggestion(
  draft: SuggestionDraft,
  client: string | null = null,
  fetcher: typeof fetch = fetch,
): Promise<SentSuggestion> {
  const response = await fetcher(suggestionsUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(client ? { [clientHeader]: client } : {}),
    },
    body: JSON.stringify(draft),
  });
  if (!response.ok) throw await failure(response, "suggestions.notSent");
  return (await response.json()) as SentSuggestion;
}

/** 이 작업창 열쇠로 보낸 건의를 공개·비공개 모두 새것부터 받는다. */
export async function fetchMySuggestions(
  client: string,
  fetcher: typeof fetch = fetch,
): Promise<MySuggestionList> {
  const response = await fetcher(`${suggestionsUrl}/mine`, {
    headers: { Accept: "application/json", [clientHeader]: client },
  });
  if (!response.ok) throw await failure(response, "suggest.loadFailed");
  return (await response.json()) as MySuggestionList;
}
