// @vitest-environment jsdom
import { act } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClockProvider } from "@/lib/clock";
import { LocalTime } from "./local-time";

const renderedAt = Date.parse("2026-09-30T20:43:10Z");
const lateLastNight = "2026-09-21T02:30:00Z";
const problems = vi.spyOn(console, "error");
let root: Root | undefined;

beforeEach(() => {
  vi.useFakeTimers({ now: renderedAt });
  problems.mockClear();
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  vi.useRealTimers();
  process.env.TZ = "UTC";
  document.body.innerHTML = "";
});

/** The page as a server on UTC sends it, then the same page once a browser in New York takes it over. */
function visitFromNewYork(node: React.ReactNode, { arrivesAfter = 0 } = {}) {
  const page = <ClockProvider renderedAt={renderedAt}>{node}</ClockProvider>;
  process.env.TZ = "UTC";
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page);
  const sent = container.querySelector("time")!.cloneNode(true) as HTMLElement;

  process.env.TZ = "America/New_York";
  vi.setSystemTime(renderedAt + arrivesAfter);
  act(() => {
    root = hydrateRoot(container, page);
  });
  return { sent, shown: () => container.querySelector("time")! };
}

describe("LocalTime on a full load", () => {
  it("shows a date in the visitor's zone, not the server's", () => {
    const { shown } = visitFromNewYork(<LocalTime at="2026-09-30T20:43:00Z" format="full" />);
    expect(shown().textContent).toBe("Sep 30, 2026, 4:43 PM");
    expect(shown().className).not.toContain("invisible");
    expect(problems).not.toHaveBeenCalled();
  });

  it("puts something from late last night on the visitor's day", () => {
    const { shown } = visitFromNewYork(<LocalTime at={lateLastNight} />);
    expect(shown().textContent).toBe("Sep 20");
    expect(shown().title).toBe("Sep 20, 2026, 10:30 PM");
  });

  it("keeps the server's guess at a date out of sight", () => {
    const { sent } = visitFromNewYork(<LocalTime at={lateLastNight} />);
    expect(sent.className).toContain("invisible");
    expect(sent.title).toBe("");
  });

  it("shows an age straight away, since it's the same everywhere", () => {
    const { sent } = visitFromNewYork(<LocalTime at="2026-09-30T20:38:00Z" />);
    expect(sent.textContent).toBe("5m");
    expect(sent.className).not.toContain("invisible");
  });

  it("brings an age up to date when the page took a while to arrive", () => {
    const { shown } = visitFromNewYork(<LocalTime at="2026-09-30T20:38:00Z" />, { arrivesAfter: 60_000 });
    expect(shown().textContent).toBe("6m");
    expect(problems).not.toHaveBeenCalled();
  });

  it("moves on while the page stays open", () => {
    const { shown } = visitFromNewYork(<LocalTime at="2026-09-30T20:43:00Z" />);
    expect(shown().textContent).toBe("now");
    act(() => vi.advanceTimersByTime(3 * 60_000));
    expect(shown().textContent).toBe("3m");
  });
});
