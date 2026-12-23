"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PendingIcon } from "@/components/ui/pending-icon";
import { useUnreadActivity, useUnreadMessages } from "@/lib/queries/unread";
import { cn } from "@/lib/utils";
import { isActive, type NavItem } from "./nav-items";
import { UnreadBadge, unreadLabel } from "./unread-badge";

/** A section of the app as an icon with its unread count on the edge, for the phone's bars. */
export function NavIcon({ item }: { item: NavItem }) {
  const { active, count } = useNavItem(item);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={unreadLabel(item.label, count)}
      className="relative grid size-control place-items-center rounded-full"
    >
      <PendingIcon icon={item.icon} className={cn(active && item.current)} />
      <UnreadBadge count={count} className="absolute top-0.5 right-0" />
    </Link>
  );
}

/** The same with its name beside it, for the side menu. */
export function NavRow({ item }: { item: NavItem }) {
  const { active, count } = useNavItem(item);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={unreadLabel(item.label, count)}
      className={cn(
        "flex h-form items-center gap-4 rounded-full pr-4.5 pl-3 text-nav hover:bg-say",
        active && "font-bold",
      )}
    >
      <PendingIcon icon={item.icon} className={cn("size-[27px]", active && item.current)} />
      {item.label} <UnreadBadge count={count} />
    </Link>
  );
}

function useNavItem({ href, badge }: NavItem) {
  const active = isActive(href, usePathname());
  const { data: activity } = useUnreadActivity(badge === "activity");
  const { data: messages } = useUnreadMessages(badge === "messages");
  return { active, count: badge && { activity, messages }[badge] };
}
