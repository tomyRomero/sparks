"use client";

import { TabNav } from "@/components/ui/tab-nav";
import type { Profile } from "@/lib/api/types";
import { usePageAddress } from "@/lib/page-address";

export function FollowTabs({ profile }: { profile: Profile }) {
  const pathname = usePageAddress().pathname.toLowerCase();
  const base = `/u/${profile.username}`;
  const tabs = [
    { href: `${base}/followers`, label: "Followers", count: profile.followerCount },
    { href: `${base}/following`, label: "Following", count: profile.followingCount },
  ].map((tab) => ({ ...tab, current: pathname === tab.href.toLowerCase() }));

  return <TabNav label="Follows" tabs={tabs} />;
}
