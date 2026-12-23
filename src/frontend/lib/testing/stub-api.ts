import { vi } from "vitest";

type Answer = object | (() => object | Promise<object>);

/**
 * Stands in for the API in a test. Answers are keyed "GET /posts/7"; a call
 * with none gets a 404. Returns the calls made, in order.
 */
export function stubApi(answers: Record<string, Answer>): string[] {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    const call = `${init?.method ?? "GET"} ${path.replace("/api/v1", "")}`;
    calls.push(call);
    const answer = answers[call];
    if (!answer) return new Response("{}", { status: 404 });
    const body = typeof answer === "function" ? await answer() : answer;
    return body instanceof Response ? body : Response.json(body);
  });
  return calls;
}

/** An answer the test gives when it's ready to. */
export function later() {
  let give!: (body: object) => void;
  const answer = new Promise<object>((resolve) => (give = resolve));
  return { answer: () => answer, give };
}
