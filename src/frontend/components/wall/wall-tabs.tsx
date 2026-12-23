"use client";

import { type Tab, TabNav } from "@/components/ui/tab-nav";
import type { Profile } from "@/lib/api/types";
import { usePageAddress } from "@/lib/page-address";
import { useProfile } from "@/lib/queries/follows";
import { cn } from "@/lib/utils";

export function WallTabs({ profile }: { profile: Profile }) {
  const base = `/u/${profile.username}`;
  return (
    <Tabs
      label="Profile sections"
      tabs={[
        { href: base, label: "Sparks" },
        { href: `${base}/pictures`, label: "Pictures", count: profile.pictureCount },
        { href: `${base}/comments`, label: "Comments", count: profile.commentCount },
        { href: `${base}/likes`, label: "Likes" },
      ]}
      className="mt-5.5 md:mt-7.5"
    />
  );
}

export function FollowTabs({ profile: initial }: { profile: Profile }) {
  const profile = useProfile(initial);
  const base = `/u/${profile.username}`;
  return (
    <Tabs
      label="Follows"
      tabs={[
        { href: `${base}/followers`, label: "Followers", count: profile.followerCount },
        { href: `${base}/following`, label: "Following", count: profile.followingCount },
      ]}
      className="mt-5.5 md:mt-6.5"
    />
  );
}

type TabsProps = { label: string; tabs: Omit<Tab, "current">[]; className: string };

function Tabs({ label, tabs, className }: TabsProps) {
  // Compared without case, since /u/Nova_Reyes shows the same wall as /u/nova_reyes.
  const pathname = usePageAddress().pathname.toLowerCase();
  return (
    <TabNav
      label={label}
      tabs={tabs.map(({ count, ...tab }) => ({
        ...tab,
        count: count || undefined,
        current: pathname === tab.href.toLowerCase(),
      }))}
      className={cn(
        "mb-0 max-md:sticky max-md:top-head max-md:z-10 max-md:in-data-scrolled:bg-wall wide:mb-0 md:[&>ul]:px-12",
        className,
      )}
    />
  );
}
