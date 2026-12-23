"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { KindSign } from "@/components/objects/kind-sign";
import { DownIcon } from "@/components/ui/icons";
import { MenuContent, MenuItem, MenuLabel } from "@/components/ui/menu";
import type { SparkKind } from "@/lib/api/types";
import { toggleKind } from "@/lib/feed";
import { kindInfo, kinds } from "@/lib/kinds";

type KindChoice = {
  selected: SparkKind[];
  onChange: (kinds: SparkKind[]) => void;
};

/** What opens a menu of what a list shows, at the end of the row of its tabs. */
export const showTriggerStyle =
  "relative ml-auto flex h-12 items-center gap-1.5 pl-3 text-base font-semibold text-soft hover:text-ink";

/** The one kind chosen, or how many; null when it's all of them. */
export function kindSummary(selected: SparkKind[]): string | null {
  if (selected.length === 0) return null;
  return selected.length === 1 ? kindInfo(selected[0]).label : `${selected.length} kinds`;
}

/** Picks any number of kinds. The menu stays open, so the list behind it changes as you pick. */
export function KindMenu({ selected, onChange }: KindChoice) {
  const summary = kindSummary(selected) ?? "All kinds";
  return (
    <Menu.Root>
      <Menu.Trigger className={showTriggerStyle} aria-label={`Kinds: ${summary}`}>
        {summary}
        <DownIcon className="size-4.5" />
      </Menu.Trigger>
      <MenuContent className="md:w-100 md:px-5 md:py-4">
        <KindRows selected={selected} onChange={onChange} />
        {selected.length > 0 && (
          <MenuItem className="text-blue" onSelect={() => onChange([])}>
            Show all kinds
          </MenuItem>
        )}
      </MenuContent>
    </Menu.Root>
  );
}

/** The ten kinds of a menu, as their signs. */
export function KindRows({ selected, onChange }: KindChoice) {
  return (
    <Menu.Group>
      <MenuLabel className="first:mt-3.5">Kinds</MenuLabel>
      <div className="-mx-1.5 mt-1 mb-2 grid grid-cols-5 gap-y-1">
        {kinds.map(({ kind, label }) => (
          <Menu.CheckboxItem
            key={kind}
            checked={selected.includes(kind)}
            onCheckedChange={() => onChange(toggleKind(selected, kind))}
            onSelect={(event) => event.preventDefault()}
            className="grid cursor-pointer justify-items-center gap-2 rounded-2xl py-2 text-[13.5px]/[1.45] font-medium text-soft outline-none data-highlighted:bg-say data-[state=checked]:font-heavy data-[state=checked]:text-blue"
          >
            <KindSign kind={kind} />
            {label}
          </Menu.CheckboxItem>
        ))}
      </div>
    </Menu.Group>
  );
}
