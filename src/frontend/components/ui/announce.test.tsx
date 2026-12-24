// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ListStatus } from "./announce";
import { CharacterCount } from "./character-count";

afterEach(cleanup);

const found = (count: number, { loading = false, hasMore = false } = {}) => ({
  data: { pages: [{ items: Array.from({ length: count }) }] },
  isPlaceholderData: loading,
  hasNextPage: hasMore,
});

describe("ListStatus", () => {
  type Shown = { shownFor: string; loading?: boolean; count?: number; hasMore?: boolean };
  const status = ({ shownFor, loading = false, count = 0, hasMore = false }: Shown) => (
    <ListStatus shownFor={shownFor} query={found(count, { loading, hasMore })} noun={["spark", "sparks"]} />
  );

  it("says what a new filter or search found, once it's there", () => {
    const { container, rerender } = render(status({ shownFor: "/", count: 20, hasMore: true }));
    rerender(status({ shownFor: "/?kind=haiku", loading: true, count: 20 }));
    expect(container.textContent).toBe("");

    rerender(status({ shownFor: "/?kind=haiku", count: 1 }));
    expect(container.textContent).toBe("1 spark found");
    rerender(status({ shownFor: "/?kind=joke", count: 20, hasMore: true }));
    expect(container.textContent).toBe("20 sparks found so far, with more below");
    rerender(status({ shownFor: "/?kind=quote" }));
    expect(container.textContent).toBe("No sparks found");
  });

  it("doesn't repeat itself as more loads or the list changes under it", () => {
    const { container, rerender } = render(status({ shownFor: "/" }));
    rerender(status({ shownFor: "/?kind=joke", count: 20, hasMore: true }));
    rerender(status({ shownFor: "/?kind=joke", count: 40 }));
    expect(container.textContent).toBe("20 sparks found so far, with more below");
  });
});

describe("CharacterCount", () => {
  /** Everything a screen reader would hear while the last fifth is typed. */
  function heardWhileTyping(max: number) {
    const { container, rerender } = render(<CharacterCount length={0} max={max} />);
    const heard: string[] = [];
    for (let length = max * 0.8; length <= max; length++) {
      rerender(<CharacterCount length={length} max={max} />);
      const announced = container.querySelector("[aria-live], [role=status]")!.textContent!;
      if (announced && announced !== heard.at(-1)) heard.push(announced);
    }
    return heard;
  }

  it("says how much is left a few times, not on every key", () => {
    expect(heardWhileTyping(500)).toEqual([
      "50 characters or fewer left",
      "20 characters or fewer left",
      "10 characters or fewer left",
      "5 characters or fewer left",
      "No characters left",
    ]);
  });
});
