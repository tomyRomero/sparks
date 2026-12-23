// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { startAt } from "@/lib/testing/next-page";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ForgotPassword } from "./forgot-password/forgot-password";
import { ResetPassword } from "./reset-password/reset-password";
import { SignInForm } from "./sign-in/sign-in-form";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

beforeEach(() => {
  stubBrowser();
  startAt("/sign-in");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const show = (page: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const fill = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const problem = (status: number, code: string) => () => Response.json({ status, code, title: code }, { status });

it("holds a refused sign in against both fields until one of them changes", async () => {
  stubApi({ "POST /auth/login": problem(401, "INVALID_CREDENTIALS") });
  show(<SignInForm returnTo="/activity" passwordReset={false} />);
  fill("Email or username", "theo_park");
  fill("Password", "not the one");
  press("Sign in");

  const refusal = await screen.findByText("Those two don’t match. Check them both.");
  await vi.waitFor(() => expect(document.activeElement).toBe(field("Password")));
  expect(field("Password").getAttribute("aria-describedby")).toBe(refusal.parentElement!.id);
  fill("Email or username", "theo");
  expect(screen.queryByText(refusal.textContent)).toBeNull();
  fill("Email or username", "theo_park");
  expect(screen.getByText(refusal.textContent)).toBeTruthy();
});

it("goes back to where a member was once they're signed in", async () => {
  stubApi({ "POST /auth/login": {} });
  show(<SignInForm returnTo="/p/7" passwordReset={false} />);
  fill("Email or username", "theo_park");
  fill("Password", "the right one");
  press("Sign in");
  await vi.waitFor(() => expect(window.location.pathname).toBe("/p/7"));
  // The page behind it is still on its way.
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Signing in…" }).disabled).toBe(true);
});

it("says where the link went, and keeps the address for another try", async () => {
  const calls = stubApi({ "POST /auth/forgot-password": {} });
  show(<ForgotPassword />);
  fill("Email", "ben@example");
  press("Send the link");
  expect(screen.getByText("Enter an email like name@example.com.")).toBeTruthy();
  expect(calls).toEqual([]);

  fill("Email", "ben@example.com");
  press("Send the link");
  const sent = await screen.findByRole("heading", { name: "Check your email" });
  expect(document.activeElement).toBe(sent);
  expect(screen.getByText(/^If ben@example\.com has an account/)).toBeTruthy();
  press("Use another email");
  expect(field("Email").value).toBe("ben@example.com");
});

it("ticks the password rule once it's met, and offers a new link for an old one", async () => {
  stubApi({ "POST /auth/reset-password": problem(400, "INVALID_RESET_LINK") });
  show(<ResetPassword token="old" />);
  const rule = () => screen.getByText("At least 8 characters").parentElement!;
  expect(rule().querySelector("svg")).toBeNull();
  fill("New password", "eight or more");
  expect(rule().querySelector("svg")).toBeTruthy();

  press("Save password");
  expect(await screen.findByRole("heading", { name: "This link is too old" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Send a new link" }).getAttribute("href")).toBe("/forgot-password");
});
