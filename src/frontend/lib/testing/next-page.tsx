import type Link from "next/link";
import { useSyncExternalStore } from "react";
import { vi } from "vitest";

// Next's own hooks need its router. These follow the browser's address,
// whoever changed it: mock next/navigation and next/link with this module.

/** Which page really loaded, for its layout. */
export const page = { layout: "(main)" };

const moved = "test:moved";
const subscribe = (tell: () => void) => {
  window.addEventListener(moved, tell);
  window.addEventListener("popstate", tell);
  return () => {
    window.removeEventListener(moved, tell);
    window.removeEventListener("popstate", tell);
  };
};

const native = { pushState: History.prototype.pushState, replaceState: History.prototype.replaceState };

/** Starts a test at an address. The stubs go with `vi.unstubAllGlobals` and `vi.restoreAllMocks`. */
export function startAt(address: string, layout = "(main)") {
  page.layout = layout;
  native.replaceState.call(window.history, null, "", address);
  for (const move of ["pushState", "replaceState"] as const) {
    vi.spyOn(window.history, move).mockImplementation((...entry) => {
      native[move].apply(window.history, entry);
      window.dispatchEvent(new Event(moved));
    });
  }
}

export const useRouter = () => router;
const router = {
  push: (href: string) => window.history.pushState(null, "", href),
  replace: (href: string) => window.history.replaceState(null, "", href),
  back: () => window.history.back(),
  refresh: () => {},
};

export const usePathname = () => useSyncExternalStore(subscribe, () => window.location.pathname);
export const useSearchParams = () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search));
export const useSelectedLayoutSegments = () => [page.layout];

export default function TestLink({
  onNavigate,
  onClick,
  prefetch,
  children,
  ...props
}: React.ComponentProps<typeof Link>) {
  return (
    <a
      {...props}
      href={String(props.href)}
      data-prefetch={prefetch}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) onNavigate?.({ preventDefault: () => event.preventDefault() });
      }}
    >
      {children}
    </a>
  );
}
