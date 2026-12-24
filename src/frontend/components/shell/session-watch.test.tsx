// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { toast } from "sonner";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sessionEnded } from "@/lib/auth/session-end";
import { SessionWatch } from "./session-watch";

const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { dismiss: vi.fn(), error: vi.fn() }) }));

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  document.body.innerHTML = "";
});

const queryClient = new QueryClient();
const watched = (
  <QueryClientProvider client={queryClient}>
    <SessionWatch viewerId={9} />
  </QueryClientProvider>
);

it("tells a member once that they're signed out, and shows the page as a guest sees it", () => {
  queryClient.setQueryData(["posts"], "with their likes");
  const watch = render(watched);
  sessionEnded();
  sessionEnded();
  expect(toast).toHaveBeenCalledOnce();
  expect(router.refresh).toHaveBeenCalledOnce();
  expect(queryClient.getQueryCache().getAll()).toEqual([]);
  watch.unmount();
});

it("says that what they wrote is kept, unless some of it isn't", () => {
  const watch = render(
    <>
      <section data-kept>
        <textarea data-unsent defaultValue="Half a message" />
      </section>
      {watched}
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
      {watched}
    </>,
  );
  sessionEnded();
  expect(toast).toHaveBeenLastCalledWith(
    "You’ve been signed out",
    expect.objectContaining({ description: "Copy what you wrote, then sign in again." }),
  );
  both.unmount();
});

it("takes the message away once a member is back, and stops listening when it unmounts", () => {
  const watch = render(watched);
  expect(toast.dismiss).toHaveBeenCalledOnce();
  watch.unmount();
  sessionEnded();
  expect(toast).not.toHaveBeenCalled();
});
