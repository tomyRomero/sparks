import { vi } from "vitest";

/** What jsdom lacks: everything is on screen and nothing is measured. */
export function stubBrowser() {
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal(
    "IntersectionObserver",
    class extends Observer {
      constructor(private tell: (entries: { isIntersecting: boolean }[]) => void) {
        super();
      }
      observe() {
        this.tell([{ isIntersecting: true }]);
      }
    },
  );
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    addEventListener() {},
    removeEventListener() {},
  }));
  Object.defineProperty(document, "fonts", { configurable: true, value: { status: "loaded" } });
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Element.prototype.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
}
