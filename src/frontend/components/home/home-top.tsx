"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { activityItem } from "@/components/shell/nav-items";
import { NavIcon } from "@/components/shell/nav-link";
import { OfflineStrip } from "@/components/shell/offline-strip";
import { PageTop } from "@/components/ui/page-top";
import { signInHref } from "@/lib/auth/return-path";
import { useViewer } from "@/lib/auth/viewer-provider";
import { WayIn } from "./way-in";

/** The head of home on a phone. A computer has the side menu instead. */
export function HomeTop() {
  const viewer = useViewer();
  return (
    <>
      <PageTop />
      <header className="sticky top-0 z-20 flex h-head items-center gap-2.25 bg-wall pr-2 pl-gutter in-data-scrolled:shadow-[0_1px_0_var(--line)] md:px-0 wide:hidden">
        <Link href="/" aria-label="Sparks home">
          <Logo className="max-[350px]:[&>:first-child]:hidden" />
        </Link>
        <div className="ml-auto flex items-center">
          {viewer ? (
            <NavIcon item={activityItem} />
          ) : (
            <>
              <Link
                href={signInHref("/")}
                className="flex h-control items-center px-3 font-semibold whitespace-nowrap max-[350px]:px-2"
              >
                Sign in
              </Link>
              <WayIn className="max-[350px]:px-3.5 max-md:mr-2" />
            </>
          )}
        </div>
      </header>
      <OfflineStrip />
    </>
  );
}
