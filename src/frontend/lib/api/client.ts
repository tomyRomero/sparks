import { sessionEnded } from "@/lib/auth/session-end";
import { ApiError } from "./problem";

type RequestOptions = Omit<RequestInit, "body"> & {
  /** A body to send as JSON. */
  json?: unknown;
  /** A body to send as is (multipart uploads). */
  body?: BodyInit;
};

type RefreshResult = "refreshed" | "signed-out" | "unavailable";

let refreshing: Promise<RefreshResult> | null = null;

/** One refresh shared by every request that found the session expired. */
export function refreshSession(): Promise<RefreshResult> {
  refreshing ??= fetch("/api/v1/auth/refresh", { method: "POST" })
    .then((response): RefreshResult => {
      if (response.ok) return "refreshed";
      if (response.status !== 401) return "unavailable";
      sessionEnded();
      return "signed-out";
    })
    .catch((): RefreshResult => "unavailable")
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** Fetch through the /api/v1 rewrite; retries once after refreshing an expired session. */
async function request(path: string, { json, body, headers, ...init }: RequestOptions): Promise<Response> {
  const send = () =>
    fetch(`/api/v1${path}`, {
      ...init,
      headers: json === undefined ? headers : { "Content-Type": "application/json", ...headers },
      body: json === undefined ? body : JSON.stringify(json),
    });

  let response = await send();
  if (response.status === 401 && !path.startsWith("/auth/")) {
    const session = await refreshSession();
    if (session === "refreshed") response = await send();
    // The session may be fine: the API couldn't say.
    if (session === "unavailable") throw new ApiError({ status: 503 });
  }

  if (!response.ok) {
    throw await ApiError.from(response);
  }
  return response;
}

export async function api<T = void>(path: string, options: RequestOptions = {}): Promise<T> {
  // 202 and 204 answers have no body.
  const text = await (await request(path, options)).text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** An answer that comes as server-sent events, each a line of JSON. */
export async function* apiEvents<T>(path: string, options: RequestOptions): AsyncGenerator<T> {
  const reader = (await request(path, options)).body!.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    const lines = (text + read.value).split("\n");
    text = lines.pop()!;
    for (const line of lines) if (line.startsWith("data: ")) yield JSON.parse(line.slice(6)) as T;
  }
}
