import { BellIcon, ChatIcon, HomeIcon, type Icon, SearchIcon } from "@/components/ui/icons";

export type NavItem = {
  href: string;
  label: string;
  icon: Icon;
  /** How the icon says it's the current page: most fill in, a filled lens would be a blot. */
  current: string;
  /** Which unread count, if any, shows as a badge. */
  badge?: "activity" | "messages";
};

const filled = "fill-current";

export const homeItem: NavItem = { href: "/", label: "Home", icon: HomeIcon, current: filled };
export const searchItem: NavItem = { href: "/search", label: "Search", icon: SearchIcon, current: "stroke-3" };
export const activityItem: NavItem = {
  href: "/activity",
  label: "Activity",
  icon: BellIcon,
  current: filled,
  badge: "activity",
};
export const messagesItem: NavItem = {
  href: "/messages",
  label: "Messages",
  icon: ChatIcon,
  current: filled,
  badge: "messages",
};

/** Whether a member's own place is the current one: their wall, or the settings behind it. */
export function isYours(wall: string, pathname: string) {
  return isActive(wall, pathname) || isActive("/settings", pathname);
}

/** Whether a nav item is the current page (Home only on exactly "/"). */
export function isActive(href: string, pathname: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
