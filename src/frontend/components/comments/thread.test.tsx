// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Comment } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { deleteComment } from "@/lib/queries/deletes";
import { addComment } from "@/lib/queries/talk";
import { hasUnsent } from "@/lib/show-error";
import { mira, sampleComment, samplePost, sampleViewer } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { forgetAllWords } from "@/lib/unsent-words";
import { Thread } from "./thread";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/p/7" }));

const own = sampleComment({ id: 41, body: "Mine too.", author: sampleViewer });

beforeEach(stubBrowser);
afterEach(() => {
  cleanup();
  forgetAllWords();
  vi.unstubAllGlobals();
});

function show(
  comments: Comment[],
  viewer: typeof sampleViewer | null = sampleViewer,
  nextCursor: number | null = null,
) {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <ViewerProvider viewer={viewer} demo={false}>
        <Thread post={samplePost()} initial={{ items: comments, nextCursor }} />
      </ViewerProvider>
    </QueryClientProvider>,
  );
  return queryClient;
}

function press(name: string | RegExp) {
  const button = screen.getByRole("button", { name });
  button.focus();
  fireEvent.click(button);
}
const type = (name: string | RegExp, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });

describe("what's said under a spark", () => {
  it("says who wrote the spark, and lets only authors change their words", () => {
    stubApi({});
    show([sampleComment({ author: mira }), own]);
    const [first, second] = screen.getAllByRole("listitem");
    expect(first.textContent).toContain("Mira ValeAuthor");
    expect(within(first).queryByRole("button", { name: "Edit" })).toBeNull();
    expect(second.textContent).toContain("You: Mine too.");
    expect(within(second).getByRole("button", { name: "Delete" })).toBeDefined();
  });

  it("gives a guest nothing to answer with", () => {
    stubApi({});
    show([sampleComment()], null);
    expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
    cleanup();
    show([], null);
    expect(screen.getByText("No comments yet")).toBeDefined();
  });

  it("shows a comment once when it's on two pages", () => {
    stubApi({});
    const queryClient = show([sampleComment()]);
    // Written while the rest of a long talk hadn't loaded yet.
    const [first, last] = [
      { items: [sampleComment(), own], nextCursor: 40 },
      { items: [sampleComment({ id: 42, body: "In between." }), own], nextCursor: null },
    ];
    queryClient.setQueryData(queryKeys.thread(7), { pages: [first, last], pageParams: [null, 40] });
    return waitFor(() => {
      const said = screen.getAllByRole("listitem").map((item) => item.textContent);
      expect(said).toHaveLength(3);
      expect(said[1]).toContain("In between.");
      expect(said[2]).toContain("Mine too.");
    });
  });

  it("keeps what they just said in view when a long talk loads again", async () => {
    const page = { items: [sampleComment()], nextCursor: 40 };
    stubApi({
      "GET /posts/7/comments": page,
      "POST /posts/7/comments": own,
      "DELETE /comments/41": () => new Response(null, { status: 204 }),
    });
    const queryClient = show(page.items, sampleViewer, page.nextCursor);
    await addComment(queryClient, 7, own.body);
    await queryClient.invalidateQueries({ queryKey: queryKeys.thread(7) });
    await waitFor(() => {
      const said = screen.getAllByRole("listitem").map((item) => item.textContent);
      expect(said).toHaveLength(2);
      expect(said[1]).toContain("Mine too.");
    });

    await deleteComment(queryClient, own);
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(1));
  });

  it("shows an answer under what it answers", async () => {
    const answer = sampleComment({ id: 50, parentCommentId: 40, body: "Same here.", author: sampleViewer });
    stubApi({
      "POST /comments/40/replies": answer,
      "GET /comments/40/replies": { items: [answer], nextCursor: null },
    });
    show([sampleComment()]);
    press("Reply");
    const field = screen.getByRole("textbox", { name: "Reply to Theo Lark" });
    expect(document.activeElement).toBe(field);
    type("Reply to Theo Lark", "Same here.");
    press("Send");
    expect(await screen.findByText("Same here.")).toBeDefined();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(screen.getAllByRole("button", { name: "Reply" })[0]);
  });

  it("leads to a page for what's answered to an answer", async () => {
    const answer = sampleComment({ id: 50, parentCommentId: 40, replyCount: 2, body: "Same here." });
    stubApi({ "GET /comments/40/replies": { items: [answer], nextCursor: null } });
    show([sampleComment({ replyCount: 1 })]);
    const more = await screen.findByRole("link", { name: "See 2 more replies" });
    expect(more.getAttribute("href")).toBe("/c/50");
  });

  it("saves an edit, and asks before one is dropped", async () => {
    stubApi({ "PATCH /comments/41": { ...own, body: "Mine as well.", editedAt: own.createdAt } });
    show([own]);
    press("Edit");
    type("Edit your comment", "Mine as well.");
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Edit your comment" }), { key: "Escape" });
    press("Keep writing");
    press("Save");
    expect(await screen.findByRole("link", { name: /, edited$/ })).toBeDefined();
    expect(screen.getByRole("listitem").textContent).toContain("You: Mine as well.");

    press("Edit");
    press("Cancel");
    expect(screen.queryByRole("textbox", { name: "Edit your comment" })).toBeNull();
  });

  it("says what goes with a deleted comment", async () => {
    stubApi({ "DELETE /comments/41": {} });
    show([{ ...own, replyCount: 3 }]);
    press("Delete");
    expect(screen.getByText(/The 3 answers under it go with it\./)).toBeDefined();
    press("Delete comment");
    await waitFor(() => expect(screen.queryByText("Mine too.")).toBeNull());
  });

  it.each(["Edit", "Delete"])("keeps a reply being written when %s is pressed", (name) => {
    stubApi({});
    show([own]);
    press("Reply");
    type("Reply to Ada Moss", "And another thing");
    press(name);
    const reply = screen.getByRole<HTMLInputElement>("textbox", { name: "Reply to Ada Moss", hidden: true });
    expect(reply.value).toBe("And another thing");
  });

  it("keeps what's typed while a reply is on its way, and leaves them where they went", async () => {
    const { answer, give } = later();
    const sent = sampleComment({ id: 50, parentCommentId: 40, body: "Same here." });
    stubApi({ "POST /comments/40/replies": answer, "GET /comments/40/replies": { items: [sent], nextCursor: null } });
    show([sampleComment()]);
    press("Reply");
    type("Reply to Theo Lark", "Same here.");
    press("Send");
    type("Reply to Theo Lark", "Same here. And the gulls");
    const elsewhere = screen.getAllByRole("link", { name: "Theo Lark" })[0];
    elsewhere.focus();
    give(sent);
    await screen.findByText("Same here.");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Reply to Theo Lark" }).value).toBe("And the gulls");
    expect(document.activeElement).toBe(elsewhere);
  });

  it("keeps what's typed while an edit is being saved", async () => {
    const { answer, give } = later();
    stubApi({ "PATCH /comments/41": answer });
    show([own]);
    press("Edit");
    type("Edit your comment", "Mine as well.");
    press("Save");
    type("Edit your comment", "Mine as well, oddly.");
    give({ ...own, body: "Mine as well.", editedAt: own.createdAt });
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeDefined());
    expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Edit your comment" }).value).toBe(
      "Mine as well, oddly.",
    );
  });

  it("counts words as unsent until they're on their way", async () => {
    const { answer, give } = later();
    stubApi({ "POST /comments/40/replies": answer });
    show([sampleComment()]);
    press("Reply");
    expect(hasUnsent(document)).toBe(false);
    type("Reply to Theo Lark", "Same here.");
    expect(hasUnsent(document)).toBe(true);
    press("Send");
    await waitFor(() => expect(hasUnsent(document)).toBe(false));
    give(sampleComment({ id: 50, parentCommentId: 40, body: "Same here." }));
    await waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
  });
});
