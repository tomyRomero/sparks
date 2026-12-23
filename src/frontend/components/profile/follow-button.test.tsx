// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Member } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { pages, sampleMember, sampleProfile } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { PeopleList } from "./people-list";
import { ProfileFollow, ProfileFollowButton, useFollowerCount } from "./profile-follow";
import { WhoToFollow } from "./who-to-follow";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
// Scrolled-to paging and link prefetching aren't what this is about.
vi.mock("@/components/ui/list-footer", () => ({ ListFooter: () => null }));
vi.mock("@/components/ui/intent-link", () => ({ IntentLink: ({ children }: React.PropsWithChildren) => children }));

const followers = queryKeys.followList("mira_vale", "followers");
let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  queryClient.setQueryData(queryKeys.suggestions, [sampleMember()]);
  queryClient.setQueryData(followers, pages(sampleMember()));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Count() {
  return <output>{useFollowerCount(0)}</output>;
}

/** One member on their profile, in a followers list and among the suggestions. */
function show() {
  const list = { items: [sampleMember()] as Member[], nextCursor: null };
  render(
    <QueryClientProvider client={queryClient}>
      <div data-testid="profile">
        <ProfileFollow profile={sampleProfile()} signedIn>
          <ProfileFollowButton username="theo_lark" />
          <Count />
        </ProfileFollow>
      </div>
      <div data-testid="list">
        <PeopleList initial={list} path="/users/mira_vale/followers" queryKey={followers} viewerId={9} empty={null} />
      </div>
      <div data-testid="suggestions">
        <WhoToFollow />
      </div>
    </QueryClientProvider>,
  );
  const button = (place: string) => within(screen.getByTestId(place)).getByRole("button");
  const following = () =>
    ["profile", "list", "suggestions"].map((place) => button(place).textContent!.startsWith("Following"));
  return { button, following, count: () => screen.getAllByRole("status").find((one) => one.tagName === "OUTPUT") };
}

it("a follow shows in every list and on the profile, before the API answers", async () => {
  const follow = later();
  stubApi({ "PUT /users/theo_lark/follow": follow.answer });
  const { button, following, count } = show();
  expect(following()).toEqual([false, false, false]);

  fireEvent.click(button("list"));
  await waitFor(() => expect(following()).toEqual([true, true, true]));
  expect(count()?.textContent).toBe("11");

  follow.give({ following: true, followerCount: 14 });
  await waitFor(() => expect(count()?.textContent).toBe("14"));
});

it("a follow that fails is taken back everywhere", async () => {
  const follow = later();
  stubApi({ "PUT /users/theo_lark/follow": follow.answer });
  const { button, following, count } = show();

  fireEvent.click(button("profile"));
  await waitFor(() => expect(following()).toEqual([true, true, true]));
  follow.give(new Response("{}", { status: 500 }));
  await waitFor(() => expect(following()).toEqual([false, false, false]));
  expect(count()?.textContent).toBe("10");
});

it("a follow isn't undone by a read of a list that began before it", async () => {
  const early = later();
  const read = vi.fn(async () => ({ items: [sampleMember({ followedByMe: true })], nextCursor: null }) as object);
  read.mockImplementationOnce(early.answer);
  stubApi({
    "GET /users/mira_vale/followers": read,
    "PUT /users/theo_lark/follow": { following: true, followerCount: 11 },
  });
  const { button, following } = show();
  void queryClient.refetchQueries({ queryKey: followers });

  fireEvent.click(button("list"));
  early.give({ items: [sampleMember()], nextCursor: null });
  await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  expect(following()).toEqual([true, true, true]);
});
