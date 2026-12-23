// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Post, ProfileComment } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { mira, sampleComment, samplePost, sampleProfile, sampleViewer, theo } from "@/lib/testing/samples";
import { startAt } from "@/lib/testing/next-page";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ThemeProvider } from "@/lib/theme";
import { HungSparks } from "./hung-sparks";
import { SmallSparks } from "./small-sparks";
import { WallComments } from "./wall-comments";
import { WallHead } from "./wall-head";
import { WallMenu } from "./wall-menu";
import { WallTabs } from "./wall-tabs";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

let calls: string[];

beforeEach(() => {
  startAt("/u/theo_lark");
  calls = stubApi({
    "GET /presence?ids=2": [{ userId: 2, online: true, lastSeenAt: null }],
    "POST /auth/logout": {},
  });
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
      <ThemeProvider initial="system">
        <ViewerProvider viewer={sampleViewer} demo={false}>
          {children}
        </ViewerProvider>
      </ThemeProvider>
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

  it("shortens a count, and speaks of one follower", () => {
    show(
      <WallHead
        profile={sampleProfile({ followerCount: 1, likesReceived: 1240 })}
        viewer="guest"
        presence={undefined}
      />,
    );
    expect(screen.getByRole("link", { name: "1 follower" }).getAttribute("href")).toBe("/u/theo_lark/followers");
    expect(head()).toContain("1.2K likes");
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

it("a tab counts what it holds, and says nothing of none", () => {
  show(<WallTabs profile={sampleProfile({ pictureCount: 0, commentCount: 3 })} />);
  expect(screen.getAllByRole("link").map((tab) => tab.textContent)).toEqual([
    "Sparks",
    "Pictures",
    "Comments3",
    "Likes",
  ]);
  expect(screen.getByRole("link", { current: "page" }).textContent).toBe("Sparks");
});

describe("the sparks on a wall", () => {
  const hang = (...items: Post[]) =>
    show(
      <HungSparks
        initial={{ items, nextCursor: null }}
        path="/users/mira_vale/posts"
        queryKey={queryKeys.profilePosts("mira_vale", "posts")}
        empty="Nothing yet"
      />,
    );

  it("names a picture beneath it, where the thing itself doesn't", () => {
    hang(
      samplePost({ id: 1, kind: "artwork", body: "Title: High water\n\nA clock at sea." }),
      samplePost({ id: 2, kind: "bookPlot", body: "Title: The long way\n\nA walk." }),
    );
    const [artwork, book] = screen.getAllByRole("article").map((one) => one.querySelector("p b")?.textContent);
    expect(artwork).toBe("High water");
    expect(book).toBeUndefined();
  });

  it("turns a joke over before it opens it", () => {
    hang(samplePost({ kind: "joke", body: "I asked for something strong.\n\nShe handed me the Wi-Fi password." }));
    const thing = screen.getByRole("link", { name: /something strong/ });
    expect(fireEvent.click(thing)).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("She handed me the Wi-Fi password.");
  });

  it("shows what to say when there are none", () => {
    hang();
    expect(document.body.textContent).toBe("Nothing yet");
  });

  it("says under a picture what was made of it, and under a like whose it is", () => {
    const post = samplePost({ kind: "photography", body: "Title: Noon\n\nA lake.", likeCount: 1, commentCount: 0 });
    const list = {
      initial: { items: [post], nextCursor: null },
      path: "/users/mira_vale/liked",
      empty: null,
    };
    show(
      <>
        <SmallSparks {...list} queryKey={queryKeys.profilePosts("mira_vale", "pictures")} under="counts" />
        <SmallSparks {...list} queryKey={queryKeys.profilePosts("mira_vale", "liked")} under="maker" />
      </>,
    );
    const [picture, liked] = screen.getAllByRole("article");
    expect(picture.textContent).toContain("Noon1 like");
    expect(picture.textContent).not.toContain("comment");
    expect(liked.textContent).toContain("Mira ValePhoto");
  });
});

it("each comment stands under the spark it's on", () => {
  const post = samplePost({ kind: "movieScript", body: "Title: The Last Signal\n\nA light." });
  const items: ProfileComment[] = [
    { ...sampleComment({ id: 40, replyCount: 2 }), post },
    { ...sampleComment({ id: 41, parentCommentId: 12 }), post: samplePost({ author: mira }) },
  ];
  show(
    <WallComments
      initial={{ items, nextCursor: null }}
      path={`/users/${theo.username}/comments`}
      queryKey={queryKeys.profileComments(theo.username)}
      empty={null}
    />,
  );
  const [first, second] = screen.getAllByRole("listitem");
  expect(first.textContent).toContain("On The Last Signal");
  expect(first.textContent).toContain("2 replies");
  expect(second.textContent).toContain("Answered a comment on Mira’s note");
  expect(second.textContent).not.toContain("replies");
  expect(second.querySelector('a[href="/c/41"]')?.textContent).toBe("Mine only keeps receipts.");
});

it("your own wall's menu changes the look and stays, then signs you out", async () => {
  show(<WallMenu />);
  fireEvent.keyDown(screen.getByRole("button", { name: "More" }), { key: "Enter" });
  fireEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(screen.getByRole("menuitemradio", { name: "Dark" }).getAttribute("aria-checked")).toBe("true");

  fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
  await waitFor(() => expect(calls).toContain("POST /auth/logout"));
  await waitFor(() => expect(window.location.pathname).toBe("/"));
  delete document.documentElement.dataset.theme;
});
