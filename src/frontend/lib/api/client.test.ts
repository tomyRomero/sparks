import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectSessionEnd, onSessionEnd } from "@/lib/auth/session-end";
import { api } from "./client";
import { errorMessage } from "./problem";

const server = vi.fn<(path: string) => Response>();
const answer = (status: number, body: object = {}) => new Response(JSON.stringify(body), { status });
const refusal = () => answer(401, { title: "Unauthorized", status: 401, code: "UNAUTHORIZED" });
const calls = () => server.mock.calls.map(([path]) => path);

const ended = vi.fn();
let stop: () => void;

beforeEach(() => {
  vi.stubGlobal("fetch", async (path: string) => server(path));
  stop = onSessionEnd(ended);
});

afterEach(() => {
  stop();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("a call after the access token has run out", () => {
  it("renews the session and goes again", async () => {
    let renewed = false;
    server.mockImplementation((path) => {
      if (path === "/api/v1/auth/refresh") renewed = true;
      return renewed ? answer(200, { liked: true }) : refusal();
    });

    await expect(api("/posts/7/like", { method: "PUT" })).resolves.toEqual({ liked: true });
    expect(calls()).toEqual(["/api/v1/posts/7/like", "/api/v1/auth/refresh", "/api/v1/posts/7/like"]);
    expect(ended).not.toHaveBeenCalled();
  });

  it("renews it once for calls that fail together", async () => {
    let renewed = false;
    server.mockImplementation((path) => {
      if (path === "/api/v1/auth/refresh") renewed = true;
      return renewed ? answer(200) : refusal();
    });

    await Promise.all([api("/activity/unread-count"), api("/conversations/unread-count")]);
    expect(calls().filter((path) => path === "/api/v1/auth/refresh")).toHaveLength(1);
  });
});

describe("a call after the session has ended", () => {
  it("says so in words, and tells the page", async () => {
    server.mockImplementation(refusal);

    const failure = await api("/posts/7/like", { method: "PUT" }).catch((error: unknown) => error);
    expect(errorMessage(failure)).toBe("You’ve been signed out. Sign in again to carry on.");
    expect(ended).toHaveBeenCalledOnce();
  });

  it("doesn't call it an ended session when the API is only unreachable", async () => {
    server.mockImplementation((path) => (path === "/api/v1/auth/refresh" ? answer(503) : refusal()));

    const failure = await api("/posts/7/like", { method: "PUT" }).catch((error: unknown) => error);
    expect(errorMessage(failure)).toBe("Something went wrong on our side. Try again in a moment.");
    expect(ended).not.toHaveBeenCalled();
  });

  it("stays quiet when the member is the one signing out", async () => {
    server.mockImplementation(refusal);

    expectSessionEnd();
    await api("/activity/unread-count").catch(() => {});
    expect(ended).not.toHaveBeenCalled();
  });

  it("leaves a wrong password to the sign-in form", async () => {
    server.mockImplementation(() => answer(401, { title: "Wrong password.", code: "INVALID_CREDENTIALS" }));

    await expect(api("/auth/login", { method: "POST" })).rejects.toThrow("Wrong password.");
    expect(ended).not.toHaveBeenCalled();
  });
});
