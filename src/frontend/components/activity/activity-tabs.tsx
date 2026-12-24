"use client";

import { SwitchTabs } from "@/components/ui/switch-tabs";
import { tabRowStyle } from "@/components/ui/tab-nav";
import { activityPath } from "@/lib/activity";
import type { ActivityFilter } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const tabs: { value: ActivityFilter | "all"; label: string; href: string }[] = [
  { value: "all", label: "All", href: activityPath(undefined) },
  { value: "likes", label: "Likes", href: activityPath("likes") },
  { value: "comments", label: "Comments", href: activityPath("comments") },
  { value: "replies", label: "Replies", href: activityPath("replies") },
  { value: "follows", label: "Follows", href: activityPath("follows") },
];

type ActivityTabsProps = {
  filter?: ActivityFilter;
  onChange?: (filter: ActivityFilter | undefined) => void;
};

export function ActivityTabs({ filter, onChange }: ActivityTabsProps) {
  return (
    <div className={cn(tabRowStyle, "mb-2 wide:mb-3")}>
      <SwitchTabs<ActivityFilter | "all">
        label="Show"
        current={filter ?? "all"}
        tabs={tabs}
        onChange={onChange && ((value) => onChange(value === "all" ? undefined : value))}
      />
    </div>
  );
}
