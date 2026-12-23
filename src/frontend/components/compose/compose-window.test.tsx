// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HomeFeed } from "@/components/home/home-feed";
import { ViewerProvider } from "@/lib/auth/viewer-provider";
import { unfiltered } from "@/lib/feed";
import { usePageAddress } from "@/lib/page-address";
import { startAt } from "@/lib/testing/next-page";
import { samplePost, sampleViewer } from "@/lib/testing/samples";
import { stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { ComposeLink } from "./compose-link";
import { ComposeWindowProvider } from "./compose-window";

vi.mock("next/navigation", () => import("@/lib/testing/next-page"));
vi.mock("next/link", () => import("@/lib/testing/next-page"));

beforeEach(() => {
  stubBrowser();
  localStorage.clear();
  vi.stubGlobal("scrollTo", vi.fn());
  startAt("/");
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Page() {
  const { pathname } = usePageAddress();
  const older = { items: [samplePost()], nextCursor: null };
  return (
    <>
      <p>{`On ${pathname}`}</p>
      <ComposeLink>New spark</ComposeLink>
      {pathname === "/" && <HomeFeed initialFilter={unfiltered} initial={older} />}
    </>
  );
}

function show() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } })}>
      <ViewerProvider viewer={sampleViewer} demo={false}>
        <ComposeWindowProvider viewer={sampleViewer}>
          <Page />
        </ComposeWindowProvider>
      </ViewerProvider>
    </QueryClientProvider>,
  );
}

const open = () => {
  const link = screen.getByRole("link", { name: "New spark" });
  link.focus();
  fireEvent.click(link);
  return link;
};
const idea = () => screen.getByRole<HTMLInputElement>("textbox", { name: "What’s the idea?" });

it("opens over the page, ready for the idea, and closes back onto it", async () => {
  stubApi({});
  show();
  const link = open();
  expect(screen.getByRole("dialog", { name: "New spark" })).toBeDefined();
  expect(document.activeElement).toBe(idea());
  expect(window.location.pathname).toBe("/create");
  expect(screen.getByText("On /")).toBeDefined();

  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(window.location.pathname).toBe("/");
  expect(document.activeElement).toBe(link);
});

it("asks before it's closed over an idea, and has it again after Back", async () => {
  stubApi({});
  show();
  open();
  fireEvent.change(idea(), { target: { value: "A lighthouse nobody visits" } });
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByRole("alertdialog", { name: "Leave it for now?" })).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Keep writing" }));
  expect(window.location.pathname).toBe("/create");

  // Back asks nothing, so nothing may be lost by it.
  act(() => window.history.back());
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  open();
  expect(idea().value).toBe("A lighthouse nobody visits");
});

it("doesn't say an idea is saved when it couldn't be", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation((key) => {
    if (key === `sparks:draft:${sampleViewer.id}`) throw new DOMException("Full", "QuotaExceededError");
  });
  stubApi({});
  show();
  open();
  fireEvent.change(idea(), { target: { value: "A lighthouse nobody visits" } });
  // Long enough for a pause in the typing to have tried.
  await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByRole("alertdialog", { name: "Discard what you wrote?" })).toBeDefined();
});

it("shows a new spark first on home, and stands there", async () => {
  const post = samplePost({ id: 70, body: "The bus was early.", author: sampleViewer, commentCount: 0, likeCount: 0 });
  stubApi({ "POST /posts": post });
  show();
  open();
  fireEvent.click(screen.getByRole("radio", { name: "Note" }));
  const note = screen.getByRole("textbox", { name: "Your note" });
  note.textContent = "The bus was early.";
  fireEvent.input(note);
  fireEvent.click(screen.getAllByRole("button", { name: "Post it" })[0]);

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const [first, second] = screen.getAllByRole("article");
  expect(first.textContent).toContain("The bus was early.");
  expect(second.textContent).toContain("The tide keeps its own diary.");
  await waitFor(() => expect(document.activeElement).toBe(first));
});
