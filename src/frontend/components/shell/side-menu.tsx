"use client";

import Link from "next/link";
import { ComposeLink } from "@/components/compose/compose-link";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { SignInIcon } from "@/components/ui/icons";
import type { CurrentUser } from "@/lib/api/types";
import { signInHref } from "@/lib/auth/return-path";
import { useHere } from "@/lib/auth/use-here";
import { usePageAddress } from "@/lib/page-address";
import { cn } from "@/lib/utils";
import { activityItem, homeItem, isYours, messagesItem, searchItem } from "./nav-items";
import { NavRow } from "./nav-link";

/** The way around on a computer. Narrower windows have the bottom bar and a head on each page instead. */
export function SideMenu({ viewer }: { viewer: CurrentUser | null }) {
  const { pathname } = usePageAddress();
  const here = useHere();
  const items = viewer ? [homeItem, searchItem, activityItem, messagesItem] : [homeItem, searchItem];
  const wall = viewer && `/u/${viewer.username}`;
  const yours = wall !== null && isYours(wall, pathname);

  return (
    <nav aria-label="Main" className="sticky top-0 hidden h-dvh flex-col items-start pt-6.5 pb-6 wide:flex">
      <Link href="/" aria-label="Sparks home" className="mb-6 ml-2.5">
        <Logo />
      </Link>
      <ul className="grid justify-items-start gap-0.5">
        {items.map((item) => (
          <li key={item.href}>
            <NavRow item={item} />
          </li>
        ))}
        {!viewer && (
          <li>
            <Link
              href={signInHref(here)}
              className="flex h-form items-center gap-4 rounded-full pr-4.5 pl-3 text-nav hover:bg-say"
            >
              <SignInIcon className="size-[27px]" />
              Sign in
            </Link>
          </li>
        )}
      </ul>
      {viewer && (
        <Button asChild className="mt-4.5 ml-2.5 h-13.5 px-7.5 text-nav font-bold">
          <ComposeLink>New spark</ComposeLink>
        </Button>
      )}
      {viewer && wall && (
        <Link
          href={wall}
          aria-current={pathname === wall ? "page" : yours || undefined}
          className={cn(
            "mt-auto flex h-15 max-w-full items-center gap-3 rounded-full pr-4.5 pl-3 text-left hover:bg-say",
            yours && "bg-say",
          )}
        >
          <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={42} />
          <span className="min-w-0">
            <span className="block truncate text-base/[1.25] font-bold">{viewer.displayName}</span>
            <span className="block text-fine/[1.45] text-soft">Your wall</span>
          </span>
        </Link>
      )}
    </nav>
  );
}
