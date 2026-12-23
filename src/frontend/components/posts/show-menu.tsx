"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { DownIcon } from "@/components/ui/icons";
import { MenuContent, MenuItem, MenuLabel, menuRowStyle, MenuTick } from "@/components/ui/menu";
import type { FeedFilter, FeedSort } from "@/lib/feed";
import { cn } from "@/lib/utils";
import { KindRows, kindSummary } from "./kind-menu";

const orders: { sort: FeedSort; label: string; short: string }[] = [
  { sort: "top", label: "Top this week", short: "Top" },
  { sort: "newest", label: "Newest", short: "Newest" },
];

type ShowMenuProps = {
  filter: FeedFilter;
  onChange: (next: Partial<FeedFilter>) => void;
};

/** The one menu for what home shows: its order, its kinds, and whether words alone count. */
export function ShowMenu({ filter, onChange }: ShowMenuProps) {
  const showing = kindSummary(filter.kinds) ?? orders.find(({ sort }) => sort === filter.sort)!.short;
  // The menu stays open: the feed behind it answers as you choose.
  const stay = (event: Event) => event.preventDefault();
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`What to show: ${showing}`}
        className="relative ml-auto flex h-12 items-center gap-0.5 pl-3 text-[16px] font-semibold text-soft hover:text-ink"
      >
        {showing}
        <DownIcon className="size-4.5" />
      </Menu.Trigger>
      <MenuContent className="md:w-100 md:px-5 md:py-4">
        <Menu.RadioGroup value={filter.sort} onValueChange={(sort) => onChange({ sort: sort as FeedSort })}>
          <MenuLabel>Order</MenuLabel>
          {orders.map(({ sort, label }) => (
            <Menu.RadioItem key={sort} value={sort} onSelect={stay} className={cn(menuRowStyle, "isolate")}>
              {label}
              <MenuTick />
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
        <KindRows selected={filter.kinds} onChange={(kinds) => onChange({ kinds })} />
        <Menu.CheckboxItem
          checked={filter.pictures}
          onCheckedChange={(pictures) => onChange({ pictures })}
          onSelect={stay}
          className={cn(menuRowStyle, "isolate")}
        >
          Only with a picture
          <MenuTick />
        </Menu.CheckboxItem>
        {filter.kinds.length > 0 && (
          <MenuItem className="text-blue" onSelect={() => onChange({ kinds: [] })}>
            Show all kinds
          </MenuItem>
        )}
      </MenuContent>
    </Menu.Root>
  );
}
