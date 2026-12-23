// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { onSessionEnd, sessionEnded } from "@/lib/auth/session-end";
import { ThemeProvider } from "@/lib/theme";
import { startAt } from "@/lib/testing/next-page";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { changeUnsentChat, chatKey, forgetUnsentChats } from "@/lib/unsent-chat";
import { changeWords, forgetAllWords } from "@/lib/unsent-words";
import { WallMenu } from "./wall-menu";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

beforeEach(() => {
  stubBrowser();
  localStorage.clear();
  startAt("/u/ada_moss");
});
afterEach(() => {
  cleanup();
  forgetUnsentChats();
  forgetAllWords();
  vi.unstubAllGlobals();
});

const logout = "POST /auth/logout";
const done = () => new Response(null, { status: 204 });

async function signOut() {
  render(
    <ThemeProvider initial="system">
      <QueryClientProvider client={new QueryClient()}>
        <WallMenu />
      </QueryClientProvider>
    </ThemeProvider>,
  );
  fireEvent.keyDown(screen.getByRole("button", { name: "More" }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));
}
const question = () => screen.queryByRole("alertdialog", { name: "Discard what you wrote?" });

it("signs out at once when there's nothing to lose", async () => {
  const calls = stubApi({ [logout]: done });
  await signOut();
  await waitFor(() => expect(window.location.pathname).toBe("/"));
  expect(question()).toBeNull();
  expect(calls).toEqual([logout]);
});

it.each([
  ["a message", () => changeUnsentChat(chatKey(9, 4), () => ({ text: "Half a thought" }))],
  ["a spark", () => localStorage.setItem("sparks:draft:9", "{}")],
  ["a comment", () => changeWords("spark 7: comment", "Half a thought")],
])("asks first when %s was written and not sent", async (_, write) => {
  write();
  const calls = stubApi({ [logout]: done });
  await signOut();
  await waitFor(() => expect(question()).not.toBeNull());
  expect(calls).toEqual([]);

  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  await waitFor(() => expect(window.location.pathname).toBe("/"));
  expect(localStorage).toHaveLength(0);
});

it("isn't told that their session ended by what was still loading", async () => {
  const tell = vi.fn();
  onSessionEnd(tell);
  stubApi({
    [logout]() {
      sessionEnded();
      return done();
    },
  });
  await signOut();
  await waitFor(() => expect(window.location.pathname).toBe("/"));
  expect(tell).not.toHaveBeenCalled();
});

it("still hears of it later when signing out failed", async () => {
  const tell = vi.fn();
  onSessionEnd(tell);
  const calls = stubApi({ [logout]: () => new Response("{}", { status: 500 }) });
  await signOut();
  await waitFor(() => expect(calls).toEqual([logout]));
  await act(() => new Promise((resolve) => setTimeout(resolve)));
  sessionEnded();
  expect(tell).toHaveBeenCalledOnce();
});
