// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { startAt } from "@/lib/testing/next-page";
import { sampleMember, samplePost } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { SearchView } from "./search-view";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));
vi.mock("@/components/shell/whos-around", () => ({ WhosAround: () => null }));
vi.mock("@/components/ui/list-footer", () => ({ ListFooter: () => null }));

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const nothing = { items: [], nextCursor: null };

function open(address: string, answers: Parameters<typeof stubApi>[0]) {
  startAt(address);
  const calls = stubApi(answers);
  const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <SearchView
        initialSearch={{ q: "", tab: "sparks", kinds: [] }}
        sparks={undefined}
        members={undefined}
        counts={undefined}
      />
    </QueryClientProvider>,
  );
  return calls;
}
const field = () => screen.getByRole<HTMLInputElement>("searchbox", { name: "Search sparks and people" });

it("answers as someone types, and keeps the search when they open a result", async () => {
  open("/search", {
    "GET /posts?q=tide": { items: [samplePost()], nextCursor: null },
    "GET /search/counts?q=tide": { sparks: 1, members: 0 },
  });
  fireEvent.change(field(), { target: { value: "tide" } });

  const hit = await screen.findByRole("link", { name: /Mira Vale Note, .* The tide keeps its own diary\./ });
  expect(hit.querySelector("mark")?.textContent).toBe("tide");
  expect(window.location.search).toBe("?q=tide");
  await waitFor(() => screen.getByRole("link", { name: /^Sparks ?1$/ }));
  fireEvent.click(hit);

  fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));
  expect(field().value).toBe("");
  screen.getByRole("button", { name: "tide" });
});

it("finds people on the other tab, for a guest to follow once signed in", async () => {
  open("/search?q=theo", {
    "GET /posts?q=theo": nothing,
    "GET /users?q=theo": { items: [sampleMember({ bio: "Up before the gulls." })], nextCursor: null },
    "GET /search/counts?q=theo": { sparks: 0, members: 1 },
  });
  await screen.findByText("Nothing for “theo”.");
  // There's nothing to choose between.
  await waitFor(() => expect(screen.queryByRole("button", { name: /^Kinds/ })).toBeNull());

  fireEvent.click(screen.getByRole("link", { name: /^People ?1$/ }));
  expect((await screen.findByRole("link", { name: "Theo Lark" })).getAttribute("href")).toBe("/u/theo_lark");
  expect(window.location.search).toBe("?q=theo&type=members");
  expect(screen.getByText("theo", { selector: "p > mark" }).parentElement?.textContent).toBe("@theo_lark");
  screen.getByText("Up before the gulls.");

  fireEvent.click(screen.getByRole("button", { name: "Follow Theo Lark" }));
  expect(window.location.href).toContain("/sign-in?next=%2Fsearch%3Fq%3Dtheo%26type%3Dmembers");
});

it("keeps the menu of kinds when the chosen ones left nothing", async () => {
  open("/search?q=tide&kind=joke", {
    "GET /posts?q=tide&kind=joke": nothing,
    "GET /search/counts?q=tide": { sparks: 0, members: 0 },
  });
  await screen.findByText("Try all kinds, or a shorter word.");
  screen.getByRole("button", { name: "Kinds: Joke" });
});

it("takes back one recent search, or all of them", async () => {
  window.localStorage.setItem("sparks:recent-searches:guest", JSON.stringify(["lighthouse", "Kenji Mori", "haiku"]));
  open("/search", { "GET /posts?q=haiku": nothing, "GET /search/counts?q=haiku": { sparks: 0, members: 0 } });
  fireEvent.click(screen.getByRole("button", { name: "Remove “lighthouse” from recent searches" }));
  expect(screen.queryByRole("button", { name: "lighthouse" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "haiku" }));
  expect(field().value).toBe("haiku");
  await screen.findByText("Nothing for “haiku”.");

  fireEvent.click(screen.getByRole("button", { name: "Clear the search" }));
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  expect(screen.queryByRole("heading", { name: "Recent" })).toBeNull();
  screen.getByRole("link", { name: "Haiku" });
});
