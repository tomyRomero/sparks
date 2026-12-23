// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { onSessionEnd, sessionEnded } from "@/lib/auth/session-end";
import { SessionWatch } from "./session-watch";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { dismiss: vi.fn(), error: vi.fn() }) }));

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  document.body.innerHTML = "";
});

it("says so and shows the page as a guest sees it", () => {
  const watch = render(<SessionWatch />);
  sessionEnded();
  sessionEnded();
  expect(toast).toHaveBeenCalledOnce();
  expect(router.refresh).toHaveBeenCalledOnce();
  watch.unmount();
});

it("leaves the page alone while something on it is unsent", () => {
  const watch = render(
    <>
      <textarea data-unsent defaultValue="Half an hour of thought" />
      <SessionWatch />
    </>,
  );
  sessionEnded();
  expect(toast).toHaveBeenCalledWith(
    "You’ve been signed out",
    expect.objectContaining({ description: "Copy what you wrote, then sign in again." }),
  );
  expect(router.refresh).not.toHaveBeenCalled();
  watch.unmount();
});

it("says so when what they wrote is kept, unless something else isn't", () => {
  const watch = render(
    <>
      <section data-kept>
        <textarea data-unsent defaultValue="Half a message" />
      </section>
      <SessionWatch />
    </>,
  );
  sessionEnded();
  expect(toast).toHaveBeenLastCalledWith(
    "You’ve been signed out",
    expect.objectContaining({ description: "What you wrote is kept. Sign in again to carry on." }),
  );
  expect(router.refresh).not.toHaveBeenCalled();
  watch.unmount();

  const both = render(
    <>
      <textarea data-unsent defaultValue="A comment" />
      <section data-kept>
        <textarea data-unsent defaultValue="Half a message" />
      </section>
      <SessionWatch />
    </>,
  );
  sessionEnded();
  expect(toast).toHaveBeenLastCalledWith(
    "You’ve been signed out",
    expect.objectContaining({ description: "Copy what you wrote, then sign in again." }),
  );
  both.unmount();
});

it("doesn't take words that are already saved for unsent ones", () => {
  const watch = render(
    <>
      <textarea defaultValue="Writes about tides." />
      <SessionWatch />
    </>,
  );
  sessionEnded();
  expect(router.refresh).toHaveBeenCalledOnce();
  watch.unmount();
});

it("takes the message away once a member is back, and stops listening when they go", () => {
  const watch = render(<SessionWatch />);
  expect(toast.dismiss).toHaveBeenCalledOnce();
  watch.unmount();
  sessionEnded();
  expect(toast).not.toHaveBeenCalled();
});

it("isn't undone by the frame before it going away", () => {
  const tell = vi.fn();
  const stopEarlier = onSessionEnd(vi.fn());
  const stop = onSessionEnd(tell);
  stopEarlier();
  sessionEnded();
  expect(tell).toHaveBeenCalledOnce();
  stop();
});
