// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { mira, samplePost, sampleViewer, theo } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ShareDialog } from "./share-dialog";

vi.mock("next/navigation", () => ({ usePathname: () => "/p/7", useSearchParams: () => new URLSearchParams() }));

const recent = { items: [{ id: 3, with: theo }], nextCursor: null };

beforeEach(stubBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function show(viewer: typeof sampleViewer | null = sampleViewer) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ViewerProvider viewer={viewer} demo={false}>
        <ShareDialog post={samplePost()} open onOpenChange={() => {}} />
      </ViewerProvider>
    </QueryClientProvider>,
  );
}

describe("sharing a spark", () => {
  it("sends it to someone, and then leads to the conversation", async () => {
    const { answer, give } = later();
    const calls = stubApi({
      "GET /conversations?limit=6": recent,
      "POST /conversations": { id: 3 },
      "POST /conversations/3/messages": answer,
    });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Send to Theo Lark" }));
    expect(screen.getByText("Sending…")).toBeDefined();
    give({});
    const sent = await screen.findByRole("link", { name: /^Sent to Theo Lark/ });
    expect(sent.getAttribute("href")).toBe("/messages/3");
    expect(calls).toContain("POST /conversations/3/messages");
  });

  it("says who it didn't reach, and tries again", async () => {
    stubApi({ "GET /conversations?limit=6": recent });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Send to Theo Lark" }));
    expect(await screen.findByText("Not sent.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Try again to Theo Lark" })).toBeDefined();
  });

  it("finds someone by name", async () => {
    stubApi({
      "GET /conversations?limit=6": recent,
      "GET /users?q=mira&limit=8": { items: [mira], nextCursor: null },
    });
    show();
    fireEvent.change(screen.getByRole("searchbox", { name: "Find someone to send it to" }), {
      target: { value: "mira" },
    });
    expect(await screen.findByRole("button", { name: "Send to Mira Vale" })).toBeDefined();
    expect(screen.queryByText("Theo Lark")).toBeNull();
  });

  it("asks a guest to sign in", () => {
    const calls = stubApi({});
    show(null);
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/sign-in?next=%2Fp%2F7");
    expect(screen.getByRole("button", { name: "Copy link" })).toBeDefined();
    expect(calls).toEqual([]);
  });
});
