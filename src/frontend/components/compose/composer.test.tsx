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

const event = (body: string, finished = false) => `data: ${JSON.stringify({ body, imagePrompt: null, finished })}\n\n`;
const film = event("Title: Out of Season\n\nEleven ships arrive.", true);
const drafted = () => new Response(film);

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

/** Types over what's there, as the browser would. */
function write(name: string, words: string) {
  field(name).textContent = words;
  fireEvent.input(field(name));
}

describe("drafting", () => {
  it("shows the draft as the spark it will be, and posts it with its idea", async () => {
    let sent: unknown;
    stubApi({ "POST /ai/drafts": drafted, "POST /posts": samplePost() });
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
    // Long enough for a pause in the typing to save it.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(loadDraft(sampleViewer.id)).toBeNull();
  });

  it("shows the words as they come, and posts only the whole draft", async () => {
    let send!: (part: string) => void;
    const answer = new ReadableStream({
      start: (controller) => (send = (part) => controller.enqueue(new TextEncoder().encode(part))),
    });
    stubApi({ "POST /ai/drafts": new Response(answer) });
    show();
    think("a lighthouse");
    press("Draft it");
    const postIt = () => screen.getAllByRole<HTMLButtonElement>("button", { name: "Post it" })[0];

    send(event("Title: Out of"));
    // The network cuts an event anywhere.
    const next = event("Title: Out of Season\n\nEleven");
    send(next.slice(0, 30));
    send(next.slice(30));
    await screen.findByText("Eleven");
    expect(screen.getByRole("status").textContent).toBe("Writing your film…");
    expect(postIt().disabled).toBe(true);

    send(film);
    await waitFor(() => expect(postIt().disabled).toBe(false));
    expect(screen.getByRole("status").textContent).toContain("Eleven ships arrive.");
  });

  it("brings back words a draft replaced", async () => {
    stubApi({ "POST /ai/drafts": drafted });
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

  it.each([
    ["another kind", () => pick("Book")],
    ["Cancel", () => press("Cancel")],
  ])("stops when they press %s", async (_, stop) => {
    const draft = later();
    stubApi({ "POST /ai/drafts": draft.answer });
    const { onCancel } = show();
    think("a lighthouse");
    press("Draft it");
    await screen.findByText("Writing your film…");

    stop();
    expect(screen.queryByText("Writing your film…")).toBeNull();
    draft.give(drafted());
    await new Promise((resolve) => setTimeout(resolve));
    expect(screen.queryByText("Eleven ships arrive.")).toBeNull();
    expect(onCancel).not.toHaveBeenCalled();
    expect((field("What’s the idea?") as HTMLInputElement).value).toBe("a lighthouse");
  });

  it.each([
    ["fails", new Response("{}", { status: 500 })],
    ["breaks off", new Response(event("Title: Out of Season\n\nEleven"))],
  ])("keeps the idea when drafting %s, to try again or write it themselves", async (_, answer) => {
    stubApi({ "POST /ai/drafts": answer });
    show();
    think("a lighthouse");
    press("Draft it");
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The draft didn’t come through. Your idea is still here.",
    );
    expect(screen.queryByText(/Eleven/)).toBeNull();
    screen.getByRole("button", { name: "Try again" });
    press("Write it yourself");
    expect(document.activeElement).toBe(field("Title"));
    expect(field("Title").textContent).toBe("");
  });

  it.each([
    [429, "AI_MEMBER_DAY_SPENT", "That’s all your AI for today. There’s more tomorrow."],
    [422, "PROMPT_DECLINED", "The AI declined that prompt. Try rephrasing it."],
  ])("says why after a %i, and drafts another idea but not the same one again", async (status, code, title) => {
    stubApi({ "POST /ai/drafts": new Response(JSON.stringify({ title, code }), { status }) });
    show();
    think("a lighthouse");
    press("Draft it");
    expect((await screen.findByRole("alert")).textContent).toBe(title);
    expect(screen.queryByRole("button", { name: /Try again|Draft it/ })).toBeNull();
    think("a harbour");
    screen.getByRole("button", { name: "Draft it" });
  });
});

describe("writing it yourself", () => {
  it("gives each line of a haiku a field of its own", () => {
    show();
    pick("Haiku");
    press("Write it yourself");
    write("First line", "No footprints today\nthe keeper still sweeps the path");
    write("Third line", "in case someone comes ");
    expect(field("Second line").textContent).toBe("the keeper still sweeps the path");
    // The space just typed is still there.
    expect(field("Third line").textContent).toBe("in case someone comes ");
    fireEvent.keyDown(field("First line"), { key: "Enter" });
    expect(document.activeElement).toBe(field("Second line"));
  });

  it("paints a picture from a description, and takes it off again", async () => {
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

  it("keeps a note after they leave, and after starting over", () => {
    const first = show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    // Back, a link and a closed window all only unmount it.
    first.unmount();
    show();
    expect(field("Your note").textContent).toBe("The 6:40 bus was early today.");
    press("Start over");
    expect(field("Your note").textContent).toBe("");
    press("Bring it back");
    expect(field("Your note").textContent).toBe("The 6:40 bus was early today.");
  });

  it("locks a note while it's being posted, and keeps it when posting fails", async () => {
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
  ])("doesn't put a late picture on the words there after %s", async (leave, before) => {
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

  it("says the draft isn't saved when the browser has no room for it", async () => {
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

  it("doesn't save a draft again once another tab has posted it or signed out", async () => {
    const { unmount } = show();
    pick("Note");
    write("Your note", "The 6:40 bus was early today.");
    await waitFor(() => expect(loadDraft(sampleViewer.id)).not.toBeNull());
    inAnotherTab(`sparks:draft:${sampleViewer.id}`, null);
    unmount();
    expect(loadDraft(sampleViewer.id)).toBeNull();
  });
});
