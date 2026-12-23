"use client";

import Link from "next/link";
import { ComposeLink } from "@/components/compose/compose-link";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "@/components/ui/icons";
import type { CurrentUser } from "@/lib/api/types";
import { usePageAddress } from "@/lib/page-address";
import { cn } from "@/lib/utils";
import { homeItem, isYours, messagesItem, searchItem } from "./nav-items";
import { NavIcon } from "./nav-link";

/** A member's way around on a phone; Activity is the bell at the head of home. */
export function BottomBar({ viewer }: { viewer: CurrentUser }) {
  const { pathname } = usePageAddress();
  const wall = `/u/${viewer.username}`;
  const yours = isYours(wall, pathname);
  // A conversation and a new spark keep the foot of the screen for writing.
  if (/^\/(create$|messages\/[^/]+)/.test(pathname)) return null;
  return (
    <nav
      aria-label="Main"
      // So does a spark's own page, for its reply line.
      className="fixed inset-x-0 bottom-0 z-30 flex h-bar items-center justify-around bg-wall px-2 pb-4 shadow-[0_-1px_0_var(--line)] in-[body:has(main_[data-foot])]:hidden wide:hidden"
    >
      <NavIcon item={homeItem} />
      <NavIcon item={searchItem} />
      <Button asChild className="w-14.5 px-0 [&_svg]:size-6">
        <ComposeLink aria-label="New spark">
          <PlusIcon className="stroke-[2.6]" />
        </ComposeLink>
      </Button>
      <NavIcon item={messagesItem} />
      <Link
        href={wall}
        aria-label="Your wall"
        aria-current={pathname === wall ? "page" : yours || undefined}
        className="grid size-control place-items-center rounded-full"
      >
        <Avatar
          name={viewer.displayName}
          src={viewer.avatarUrl}
          size={32}
          className={cn(yours && "shadow-[0_0_0_2.5px_var(--wall),0_0_0_4.5px_var(--ink)]")}
        />
      </Link>
    </nav>
  );
}
