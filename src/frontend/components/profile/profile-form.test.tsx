// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isWriting } from "@/lib/show-error";
import { sampleProfile } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ProfileForm } from "./profile-form";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

beforeEach(stubBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const profile = sampleProfile({ displayName: "Theo Lark", bio: "Writes about tides." });

it.each([
  ["Name", "Theo Larkin"],
  ["Bio", "Writes about tides, and boats."],
])("counts a changed %s as unsent until it's saved", async (field, words) => {
  const updated = { ...profile, displayName: field === "Name" ? words : profile.displayName };
  stubApi({ "PATCH /users/me": { ...updated, bio: field === "Bio" ? words : profile.bio } });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProfileForm profile={profile} />
    </QueryClientProvider>,
  );
  expect(isWriting()).toBe(false);
  fireEvent.change(screen.getByRole("textbox", { name: field }), { target: { value: words } });
  expect(isWriting()).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
  await vi.waitFor(() => expect(isWriting()).toBe(false));
});
