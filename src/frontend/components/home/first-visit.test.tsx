// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { sampleMember, sampleProfile } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { FirstVisit } from "./first-visit";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function show(hidden: React.ComponentProps<typeof FirstVisit>["hidden"] = []) {
  const profile = sampleProfile({ id: 9, username: "ada_moss", followingCount: 0, postCount: 0 });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })}>
      <FirstVisit profile={profile} suggestions={[sampleMember()]} hidden={hidden} />
    </QueryClientProvider>,
  );
}
const step = (name: string) => within(screen.getByRole("heading", { name }).closest("li")!);

it("marks a step done as it's done", async () => {
  stubApi({ "PUT /users/theo_lark/follow": { following: true, followerCount: 1 } });
  show();
  step("Follow someone").getByRole("button", { name: "See people" });
  fireEvent.click(screen.getByRole("button", { name: "Follow Theo Lark" }));
  await waitFor(() => step("Follow someone").getByText("Done"));
  expect(step("Follow someone").queryByRole("button")).toBeNull();
});

it("remembers what was put away, and brings the people back when asked for", () => {
  Element.prototype.scrollIntoView = vi.fn();
  show();
  fireEvent.click(screen.getByRole("button", { name: "Hide People to follow" }));
  expect(screen.queryByRole("region", { name: "People to follow" })).toBeNull();
  expect(document.cookie).toContain("sparks_first_visit_9=people");

  fireEvent.click(screen.getByRole("button", { name: "See people" }));
  screen.getByRole("region", { name: "People to follow" });
  expect(document.cookie).not.toContain("people");
});
