import { vi } from "vitest";

/** What jsdom has none of, as a page finds it: everything on screen, nothing measured, no motion. */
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
