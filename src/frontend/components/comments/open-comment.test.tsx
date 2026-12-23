// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Comment } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { mira, sampleComment, samplePost, sampleViewer } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { OpenComment } from "./open-comment";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace }),
  usePathname: () => "/c/40",
  useSearchParams: () => new URLSearchParams(),
}));

const comment = sampleComment();
const own = sampleComment({ author: sampleViewer });
const parent = sampleComment({ id: 30, author: mira, body: "Tell us yours." });
const answer = sampleComment({ id: 50, parentCommentId: 40, author: mira, body: "Same here." });

beforeEach(stubBrowser);
afterEach(() => {
  cleanup();
  replace.mockClear();
  vi.unstubAllGlobals();
});

type Shown = { comment?: Comment; parent?: Comment | null; replies?: Comment[]; viewer?: typeof sampleViewer | null };

function show({ comment: initial = comment, parent = null, replies = [], viewer = sampleViewer }: Shown = {}) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } })}>
      <ViewerProvider viewer={viewer} demo={false}>
        <OpenComment
          initial={initial}
          on={samplePost()}
          parent={parent}
          replies={{ items: replies, nextCursor: null }}
        />
      </ViewerProvider>
    </QueryClientProvider>,
  );
}

const link = (name: RegExp) => screen.getByRole("link", { name }).getAttribute("href");
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

it("leads to the spark it's on and the comment it answers", () => {
  stubApi({});
  show({ parent, replies: [answer] });
  expect(link(/^The tide keeps its own diary\./)).toBe("/p/7");
  expect(link(/^In answer to ?Mira Vale/)).toBe("/c/30");
  within(screen.getByRole("article", { name: "Comment by Theo Lark" })).getByText("Mine only keeps receipts.");
  const replies = screen.getByRole("region", { name: "Replies" });
  expect(within(replies).getByRole("listitem").textContent).toContain("Same here.");
});

it("takes a reply, and shows it under the comment", async () => {
  const calls = stubApi({
    "POST /comments/40/replies": answer,
    "GET /comments/40/replies": { items: [answer], nextCursor: null },
  });
  show();
  press(/^Reply, ?0 so far$/);
  const field = screen.getByRole("textbox", { name: "Reply to Theo Lark" });
  expect(document.activeElement).toBe(field);
  fireEvent.change(field, { target: { value: "Same here." } });
  press("Send");
  await screen.findByText("Same here.");
  expect(calls).toContain("POST /comments/40/replies");
  screen.getByRole("button", { name: /^Reply, ?1 so far$/ });
});

it("lets only its author change it", async () => {
  stubApi({ "PATCH /comments/40": { ...own, body: "Mine keeps nothing.", editedAt: own.createdAt } });
  show();
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  cleanup();

  show({ comment: own });
  press("Edit");
  fireEvent.change(screen.getByRole("textbox", { name: "Edit your comment" }), {
    target: { value: "Mine keeps nothing." },
  });
  press("Save");
  await screen.findByText("Mine keeps nothing.");
  screen.getByText(/, edited$/);
});

it.each([
  ["the spark", null, "/p/7"],
  ["the comment it answered", parent, "/c/30"],
])("goes back to %s once it's deleted", async (_, above, path) => {
  stubApi({ "DELETE /comments/40": {} });
  show({ comment: own, parent: above });
  press("Delete");
  press("Delete comment");
  await waitFor(() => expect(replace).toHaveBeenCalledWith(path));
});

it("asks a guest to sign in", () => {
  stubApi({});
  show({ viewer: null });
  screen.getByText("No replies yet");
  expect(link(/^Sign in to reply$/)).toContain("/sign-in");
  expect(screen.queryByRole("textbox")).toBeNull();
});
