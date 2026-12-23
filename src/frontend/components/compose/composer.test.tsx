// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadDraft } from "@/lib/compose-draft";
import { inAnotherTab } from "@/lib/testing/other-tab";
import { samplePost, sampleViewer } from "@/lib/testing/samples";
import { later, stubApi } from "@/lib/testing/stub-api";
import { stubBrowser } from "@/lib/testing/stub-browser";
import { Composer } from "./composer";

const film = { body: "Title: Out of Season\n\nEleven ships arrive.", imagePrompt: null };

beforeEach(() => {
  stubBrowser();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function show() {
  const [onCancel, onPosted] = [vi.fn(), vi.fn()];
  const page = render(
    <QueryClientProvider client={new QueryClient()}>
      <Composer viewer={sampleViewer} heading="New spark" onCancel={onCancel} onPosted={onPosted} />
    </QueryClientProvider>,
  );
  return { ...page, onCancel, onPosted };
}

const field = (name: string) => screen.getByRole("textbox", { name });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const pick = (kind: string) => fireEvent.click(screen.getByRole("radio", { name: kind }));
const think = (idea: string) => fireEvent.change(field("What’s the idea?"), { target: { value: idea } });

/** Types over what stands there, as the browser would. */
function write(name: string, words: string) {
  field(name).textContent = words;
  fireEvent.input(field(name));
}

describe("drafting", () => {
  it("draws the draft where it will stand, and posts it with its idea", async () => {
    let sent: unknown;
    stubApi({ "POST /ai/drafts": film, "POST /posts": samplePost() });
    const send = globalThis.fetch;
    vi.stubGlobal("fetch", (path: string, init: RequestInit) => {
      if (path.endsWith("/posts")) sent = JSON.parse(init.body as string);
      return send(path, init);
    });
    const { onPosted } = show();
    think("a lighthouse nobody visits");
    fireEvent.keyDown(field("What’s the idea?"), { key: "Enter" });
    await waitFor(() => expect(field("Title").textContent).toBe("Out of Season"));
    expect(field("Description").textContent).toBe("Eleven ships arrive.");
    screen.getByText("A lighthouse nobody visits");

    write("Description", "Twelve ships arrive.");
    fireEvent.click(screen.getAllByRole("button", { name: "Post it" })[0]);
    await waitFor(() => expect(onPosted).toHaveBeenCalled());
    expect(sent).toMatchObject({
      kind: "movieScript",
      body: "Title: Out of Season\n\nTwelve ships arrive.",
      aiPrompt: "a lighthouse nobody visits",
    });
    // Long enough for a pause in the typing to have saved it.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(loadDraft(sampleViewer.id)).toBeNull();
  });

  it("brings back words a draft replaced", async () => {
    stubApi({ "POST /ai/drafts": film });
    show();
    press("Write it yourself");
    write("Description", "My own words");
    press("Draft it for me");
    think("a lighthouse");
    press("Draft it");
    await waitFor(() => expect(field("Description").textContent).toBe("Eleven ships arrive."));

    press("Bring it back");
    expect(field("Description").textContent).toBe("My own words");
  });

  it("stops calling it a draft once its words are gone", async () => {
    stubApi({ "POST /ai/drafts": film });
    show();
    think("a lighthouse");
    press("Draft it");
    await screen.findByText(/Drafted with AI/);

    write("Title", "");
    write("Description", "");
    expect(screen.queryByText(/Drafted with AI/)).toBeNull();
  });

  it.each([
    ["another kind", () => pick("Book")],
    ["Cancel", () => press("Cancel")],
  ])("is stopped by %s", async (_, stop) => {
    const draft = later();
    stubApi({ "POST /ai/drafts": draft.answer });
    const { onCancel } = show();
    think("a lighthouse");
    press("Draft it");
    await screen.findByText("Writing your film…");

    stop();
    expect(screen.queryByText("Writing your film…")).toBeNull();
    draft.give(film);
    await new Promise((resolve) => setTimeout(resolve));
    expect(screen.queryByText("Eleven ships arrive.")).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
    expect((field("What’s the idea?") as HTMLInputElement).value).toBe("a lighthouse");
  });

  it("keeps the idea when the draft doesn't come, and leaves two ways on", async () => {
    stubApi({ "POST /ai/drafts": new Response("{}", { status: 500 }) });
    show();
    think("a lighthouse");
    press("Draft it");
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The draft didn’t come through. Your idea is still here.",
    );
    screen.getByRole("button", { name: "Try again" });
    press("Write it yourself");
    expect(document.activeElement).toBe(field("Title"));
  });

  it("doesn't offer to try again once the hour's drafts are used up", async () => {
    stubApi({ "POST /ai/drafts": new Response("{}", { status: 429 }) });
    show();
    think("a lighthouse");
    press("Draft it");
    expect((await screen.findByRole("alert")).textContent).toBe("That’s a lot of drafts. Try again in a while.");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});

describe("writing it yourself", () => {
  it("sets a haiku line by line", () => {
    show();
    pick("Haiku");
    press("Write it yourself");
    write("First line", "No footprints today\nthe keeper still sweeps the path");
    write("Third line", "in case someone comes ");
    expect(field("Second line").textContent).toBe("the keeper still sweeps the path");
    // The space just typed is still there to go on from.
    expect(field("Third line").textContent).toBe("in case someone comes ");
    fireEvent.keyDown(field("First line"), { key: "Enter" });
    expect(document.activeElement).toBe(field("Second line"));
  });

  it("asks what a picture should show, then waits for it", async () => {
    const picture = later();
    stubApi({ "POST /ai/images": picture.answer });
    show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    press("Paint one");
    fireEvent.change(field("What should it show?"), { target: { value: "A bus at dawn" } });
    press("Paint it");
    await screen.findByText("Painting your picture…");
    picture.give({ key: "images/9/bus.png", url: "/files/images/9/bus.png" });
    fireEvent.click(await screen.findByRole("button", { name: "Remove the picture" }));
    expect(screen.queryByRole("button", { name: "Remove the picture" })).toBeNull();
  });

  it("is there again however they left", () => {
    const first = show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    // Back, a link and a closed window all just take it away.
    first.unmount();
    show();
    expect(field("Your note").textContent).toBe("The 6:40 bus was early today.");
    press("Start over");
    expect(field("Your note").textContent).toBe("");
    press("Bring it back");
    expect(field("Your note").textContent).toBe("The 6:40 bus was early today.");
  });

  it("brings back words set aside before they left", () => {
    const first = show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    press("Start over");
    first.unmount();
    show();
    expect(field("Your note").textContent).toBe("");
    press("Bring it back");
    expect(field("Your note").textContent).toBe("The 6:40 bus was early today.");
  });

  it("can't be changed while it's on its way, and stays when it doesn't get there", async () => {
    const answer = later();
    stubApi({ "POST /posts": answer.answer });
    const { container, onPosted } = show();
    pick("Note");
    write("Your note", "The bus was early.");
    fireEvent.keyDown(field("Your note"), { key: "Enter", metaKey: true });
    await waitFor(() => expect(container.querySelector("[inert] [aria-label='Your note']")).not.toBeNull());

    answer.give(new Response("{}", { status: 500 }));
    await waitFor(() => expect(container.querySelector("[inert]")).toBeNull());
    expect(field("Your note").textContent).toBe("The bus was early.");
    expect(onPosted).not.toHaveBeenCalled();
  });

  it.each([
    ["Start over", () => {}],
    ["Bring it back", () => press("Start over")],
  ])("doesn't put a late picture on what stands there after %s", async (leave, before) => {
    const picture = later();
    stubApi({ "POST /ai/images": picture.answer });
    show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    before();
    write("Your note", "Another note.");
    press("Paint one");
    fireEvent.change(field("What should it show?"), { target: { value: "A bus at dawn" } });
    press("Paint it");
    await screen.findByText("Painting your picture…");

    press(leave);
    expect(screen.queryByText("Painting your picture…")).toBeNull();
    picture.give({ key: "images/9/bus.png", url: "/files/images/9/bus.png" });
    await new Promise((resolve) => setTimeout(resolve));
    expect(screen.queryByRole("button", { name: "Remove the picture" })).toBeNull();
  });

  it("says it isn't saved when the browser has no room for it", async () => {
    const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation((key) => {
      if (key === `sparks:draft:${sampleViewer.id}`) throw new DOMException("Full", "QuotaExceededError");
    });
    show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    await screen.findByText(/can’t keep drafts/);
    expect(field("Your note").closest("[data-kept]")).toBeNull();

    full.mockRestore();
    write("Your note", "The bus was early.");
    await screen.findByText(/Saved in this browser/);
    expect(field("Your note").closest("[data-kept]")).not.toBeNull();
  });

  it("isn't kept again once another tab has posted it or signed out", async () => {
    const { unmount } = show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    await waitFor(() => expect(loadDraft(sampleViewer.id)).not.toBeNull());
    inAnotherTab(`sparks:draft:${sampleViewer.id}`, null);
    unmount();
    expect(loadDraft(sampleViewer.id)).toBeNull();
  });
});
