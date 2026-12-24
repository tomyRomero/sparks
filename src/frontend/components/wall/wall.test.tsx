// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ProfileComment } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { mira, sampleComment, samplePost, sampleProfile, sampleViewer, theo } from "@/lib/testing/samples";
import { startAt } from "@/lib/testing/next-page";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { HungSparks } from "./hung-sparks";
import { WallComments } from "./wall-comments";
import { WallHead } from "./wall-head";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

let calls: string[];

beforeEach(() => {
  startAt("/u/theo_lark");
  calls = stubApi({ "GET /presence?ids=2": [{ userId: 2, online: true, lastSeenAt: null }] });
  stubBrowser();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function show(children: React.ReactNode) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })}>
      <ViewerProvider viewer={sampleViewer} demo={false}>
        {children}
      </ViewerProvider>
    </QueryClientProvider>,
  );
}

const head = () => screen.getByRole("region", { name: "Profile" }).textContent;

describe("the head of a wall", () => {
  it("says when they were last here, until they're here now", async () => {
    const seen = new Date(Date.now() - 12 * 60_000).toISOString();
    show(
      <WallHead profile={sampleProfile()} viewer="member" presence={{ userId: 2, online: false, lastSeenAt: seen }} />,
    );
    expect(head()).toContain("Active 12 minutes ago.");
    await waitFor(() => expect(head()).toContain("Online now."));
    expect(head()).not.toContain("Active");
  });

  it.each(["Follow Theo Lark", "Message"])("sends a guest who presses %s to sign in and back", (name) => {
    show(<WallHead profile={sampleProfile()} viewer="guest" presence={undefined} />);
    fireEvent.click(screen.getByRole("button", { name }));
    expect(window.location.pathname + window.location.search).toBe("/sign-in?next=%2Fu%2Ftheo_lark");
    expect(calls).toEqual([]);
  });

  it("puts a username where there's no bio, but not on your own wall", () => {
    show(<WallHead profile={sampleProfile()} viewer="guest" presence={undefined} />);
    expect(head()).toContain("@theo_lark");
    cleanup();
    show(<WallHead profile={sampleProfile()} viewer="self" presence={undefined} />);
    expect(head()).not.toContain("@theo_lark");
    expect(screen.getByRole("link", { name: "Edit wall" })).toBeDefined();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

it("has the controls on your own spark and comment, never on another member's", () => {
  const mine = { id: 41, author: sampleViewer };
  const sparks = [samplePost(mine), samplePost()];
  const comments = [sampleComment(mine), sampleComment()].map((said) => ({ ...said, post: samplePost() }));
  show(
    <>
      <HungSparks initial={{ items: sparks, nextCursor: null }} path="/sparks" queryKey={["sparks"]} empty={null} />
      <WallComments initial={{ items: comments, nextCursor: null }} path="/said" queryKey={["said"]} empty={null} />
    </>,
  );
  for (const name of ["Spark options", "Edit", "Delete"])
    expect(screen.getAllByRole("button", { name })).toHaveLength(1);
});

it("names the spark each comment on a wall is on", () => {
  const post = samplePost({ kind: "movieScript", body: "Title: The Last Signal\n\nA light." });
  const items: ProfileComment[] = [
    { ...sampleComment({ id: 40, replyCount: 2 }), post },
    { ...sampleComment({ id: 41, parentCommentId: 12 }), post: samplePost({ author: mira }) },
    { ...sampleComment({ id: 42, likeCount: 1 }), post: samplePost({ author: sampleViewer }) },
  ];
  show(
    <WallComments
      initial={{ items, nextCursor: null }}
      path={`/users/${theo.username}/comments`}
      queryKey={queryKeys.profileComments(theo.username)}
      empty={null}
    />,
  );
  const [first, second, third] = screen.getAllByRole("listitem");
  expect(first.textContent).toContain("On The Last Signal");
  expect(first.textContent).toContain("2 replies");
  expect(second.textContent).toContain("Answered a comment on Mira’s note");
  expect(second.textContent).not.toMatch(/likes|replies/);
  expect(third.textContent).toContain("On your note");
  expect(third.textContent).toContain("1 like");
  expect(second.querySelector('a[href="/c/41"]')?.textContent).toBe("Mine only keeps receipts.");
});
