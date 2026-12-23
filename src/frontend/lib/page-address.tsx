"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useContext, useMemo } from "react";

/** The address of the page a spark is open over; null while the address is the page's own. */
const Beneath = createContext<string | null>(null);

export const BeneathProvider = Beneath.Provider;

/** The page's own address, which a spark's stands in for while one is open over it. */
export function usePageAddress(): { pathname: string; params: URLSearchParams } {
  const beneath = useContext(Beneath);
  const pathname = usePathname();
  const params = useSearchParams();
  return useMemo(() => {
    if (beneath === null) return { pathname, params };
    const page = new URL(beneath, window.location.origin);
    return { pathname: page.pathname, params: page.searchParams };
  }, [beneath, pathname, params]);
}
