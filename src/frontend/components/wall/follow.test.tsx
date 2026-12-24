// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WhoToFollow } from "@/components/profile/who-to-follow";
import { PeopleResults } from "@/components/search/people-results";
import type { Member } from "@/lib/api/types";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { pages, sampleMember, sampleProfile, sampleViewer } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { PeopleList } from "./people-list";
import { WallHead } from "./wall-head";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/ui/list-footer", () => ({ ListFooter: () => null }));
vi.mock("@/components/ui/intent-link", () => ({ IntentLink: ({ children }: React.PropsWithChildren) => children }));

const followers = queryKeys.followList("mira_vale", "followers");
let queryClient: QueryClient;

beforeEach(() => {
  queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  queryClient.setQueryData(queryKeys.suggestions, [sampleMember()]);
  queryClient.setQueryData(followers, pages(sampleMember()));
  queryClient.setQueryData(queryKeys.presenceOf([sampleMember().id]), []);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** One member on their wall, in a followers list, among the suggestions and in a search. */
function show() {
  const list = { items: [sampleMember()] as Member[], nextCursor: null };
  render(
    <QueryClientProvider client={queryClient}>
      <div data-testid="wall">
        <WallHead profile={sampleProfile()} viewer="member" presence={undefined} />
      </div>
      <div data-testid="list">
        <PeopleList initial={list} path="/users/mira_vale/followers" queryKey={followers} viewerId={9} empty={null} />
      </div>
      <div data-testid="suggestions">
        <WhoToFollow />
      </div>
      <div data-testid="search">
        <ViewerProvider viewer={sampleViewer} demo={false}>
          <PeopleResults q="theo" initial={list} />
        </ViewerProvider>
      </div>
    </QueryClientProvider>,
  );
  const button = (place: string) => within(screen.getByTestId(place)).getByRole("button", { name: /^Follow/ });
  const following = () =>
    ["wall", "list", "suggestions", "search"].map((place) => button(place).textContent!.startsWith("Following"));
  const count = () => screen.getByRole("link", { name: /follower/ }).textContent;
  return { button, following, count };
}

it("a follow shows in every list and on the profile, before the API answers", async () => {
  const follow = later();
  stubApi({ "PUT /users/theo_lark/follow": follow.answer });
  const { button, following, count } = show();
  expect(following()).toEqual([false, false, false, false]);

  fireEvent.click(button("list"));
  await waitFor(() => expect(following()).toEqual([true, true, true, true]));
  expect(count()).toBe("11 followers");

  follow.give({ following: true, followerCount: 14 });
  await waitFor(() => expect(count()).toBe("14 followers"));
});
