// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { OfflineStrip } from "./offline-strip";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("comes when the network goes, and leaves when it's back", () => {
  const network = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  const change = (onLine: boolean) =>
    act(() => {
      network.mockReturnValue(onLine);
      window.dispatchEvent(new Event(onLine ? "online" : "offline"));
    });
  render(<OfflineStrip />);
  const strip = screen.getByRole("status");
  expect(strip.textContent).toBe("");
  change(false);
  expect(strip.textContent).toMatch(/offline/);
  change(true);
  expect(strip.textContent).toBe("");
});
