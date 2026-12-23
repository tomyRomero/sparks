// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isWriting } from "@/lib/show-error";
import { ThemeProvider } from "@/lib/theme";
import { startAt } from "@/lib/testing/next-page";
import { sampleProfile } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ProfileForm } from "./profile-form";
import { Settings } from "./settings";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

beforeEach(() => {
  stubBrowser();
  startAt("/settings/profile");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const profile = sampleProfile({ displayName: "Theo Lark", bio: "Writes about tides." });

function showSettings() {
  render(
    <ThemeProvider initial="system">
      <QueryClientProvider client={new QueryClient()}>
        <Settings>
          <ProfileForm profile={profile} />
        </Settings>
        <Link href="/activity">Activity</Link>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}
const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const fill = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const saveButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Save" });

it.each([
  ["Name", "Theo Larkin"],
  ["Bio", "Writes about tides, and boats."],
])("counts a changed %s as unsent until it's saved", async (name, words) => {
  const updated = { ...profile, displayName: name === "Name" ? words : profile.displayName };
  stubApi({ "PATCH /users/me": { ...updated, bio: name === "Bio" ? words : profile.bio } });
  showSettings();
  expect(isWriting()).toBe(false);
  expect(saveButton().disabled).toBe(true);
  fill(name, words);
  expect(isWriting()).toBe(true);

  press("Save");
  await vi.waitFor(() => expect(isWriting()).toBe(false));
  expect(saveButton().disabled).toBe(true);
});

it("holds the API's word against a name until it changes", async () => {
  const errors = { displayName: ["That name is taken."] };
  stubApi({ "PATCH /users/me": () => Response.json({ status: 400, errors }, { status: 400 }) });
  showSettings();
  fill("Name", "Theo");
  press("Save");
  await screen.findByText("That name is taken.");
  await vi.waitFor(() => expect(document.activeElement).toBe(field("Name")));
  fill("Name", "Theo L");
  expect(screen.queryByText("That name is taken.")).toBeNull();
});

it("says why a picture won't do, and sends nothing", () => {
  const calls = stubApi({});
  showSettings();
  const picture = screen.getByLabelText<HTMLInputElement>(/picture/i, { selector: "input" });
  const tooLarge = new File([new Uint8Array(3 * 1024 * 1024)], "me.png", { type: "image/png" });
  fireEvent.change(picture, { target: { files: [tooLarge] } });
  expect(screen.getByRole("alert").textContent).toBe("That picture is 3 MB. Pictures can be up to 2 MB.");
  expect(picture.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
  expect(calls).toEqual([]);
});

it("asks before a link or signing out loses what isn't saved", () => {
  const calls = stubApi({});
  showSettings();
  fill("Bio", "Writes about boats.");
  fireEvent.click(screen.getByRole("link", { name: "Activity" }));
  expect(screen.getByRole("alertdialog", { name: "Discard what you wrote?" })).toBeTruthy();
  press("Keep writing");
  expect(window.location.pathname).toBe("/settings/profile");

  press("Sign out");
  expect(screen.getByRole("alertdialog", { name: "Discard what you wrote?" })).toBeTruthy();
  expect(calls).toEqual([]);
  press("Keep writing");

  fireEvent.click(screen.getByRole("link", { name: "Activity" }));
  press("Discard");
  expect(window.location.pathname).toBe("/activity");
});
