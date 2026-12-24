// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { startAt } from "@/lib/testing/next-page";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ForgotPassword } from "./forgot-password/forgot-password";
import { ResetPassword } from "./reset-password/reset-password";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

beforeEach(() => {
  stubBrowser();
  startAt("/sign-in");
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const show = (page: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const fill = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });
const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole("button", { name })));

it("says where the reset link went, and keeps the address for another try", async () => {
  const calls = stubApi({ "POST /auth/forgot-password": {} });
  show(<ForgotPassword />);
  fill("Email", "ben@example");
  await press("Send the link");
  expect(screen.getByText("Enter an email like name@example.com.")).toBeTruthy();
  expect(calls).toEqual([]);

  fill("Email", "ben@example.com");
  await press("Send the link");
  const sent = screen.getByRole("heading", { name: "Check your email" });
  expect(document.activeElement).toBe(sent);
  expect(screen.getByText(/^If ben@example\.com has an account/)).toBeTruthy();
  await press("Use another email");
  expect(field("Email").value).toBe("ben@example.com");
});

it("ticks the new password's rule once it's met, and offers a new link when this one is too old", async () => {
  const refusal = { status: 400, code: "INVALID_RESET_LINK", title: "This link is too old." };
  stubApi({ "POST /auth/reset-password": Response.json(refusal, { status: 400 }) });
  show(<ResetPassword token="old" />);
  const rule = () => screen.getByText("At least 8 characters").parentElement!;
  expect(rule().querySelector("svg")).toBeNull();
  fill("New password", "eight or more");
  expect(rule().querySelector("svg")).toBeTruthy();

  await press("Save password");
  expect(screen.getByRole("heading", { name: "This link is too old" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Get a new link" }).getAttribute("href")).toBe("/forgot-password");
});
