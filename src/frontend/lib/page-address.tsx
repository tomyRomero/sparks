"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useContext, useMemo } from "react";

/** Null while the address is the page's own. */
const Beneath = createContext<string | null>(null);

type BeneathProps = {
  /** Something with its own address is open over the page. */
  covered: boolean;
  children: React.ReactNode;
};

export function BeneathProvider({ covered, children }: BeneathProps) {
  const outer = useContext(Beneath);
  return <Beneath value={covered ? addressBeneath() : outer}>{children}</Beneath>;
}

/** Changes the address without leaving the page. */
export function openOver(address: string) {
  const beneath = window.location.pathname + window.location.search;
  window.history.pushState({ beneath }, "", address);
}

export const addressBeneath = (): string => window.history.state?.beneath ?? "/";

/** The page's own address, whatever is open over it. */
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
