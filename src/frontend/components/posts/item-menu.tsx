"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { useRef } from "react";
import { BinIcon, EditIcon, MoreIcon } from "@/components/ui/icons";
import { MenuContent, MenuItem } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

type ItemMenuProps = {
  /** What the menu is for, as a screen reader hears the button: "Spark options". */
  label: string;
  onEdit: () => void;
  onDelete: () => void;
  className?: string;
};

export function ItemMenu({ label, onEdit, onDelete, className }: ItemMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const chosen = useRef<(() => void) | null>(null);

  return (
    // Not modal: a modal menu that hands focus to the delete dialog can leave
    // the page unclickable once both close.
    <Menu.Root modal={false}>
      <Menu.Trigger
        ref={trigger}
        aria-label={label}
        className={cn(
          "grid size-touch shrink-0 place-items-center rounded-full text-soft hover:text-ink data-[state=open]:text-ink",
          className,
        )}
      >
        <MoreIcon />
      </Menu.Trigger>
      <MenuContent
        // Focus is back on the button first, so what was chosen can give it back there too.
        onCloseAutoFocus={(event) => {
          const act = chosen.current;
          if (!act) return;
          chosen.current = null;
          event.preventDefault();
          trigger.current?.focus();
          act();
        }}
      >
        <MenuItem onSelect={() => (chosen.current = onEdit)}>
          <EditIcon /> Edit
        </MenuItem>
        <MenuItem danger onSelect={() => (chosen.current = onDelete)}>
          <BinIcon /> Delete
        </MenuItem>
      </MenuContent>
    </Menu.Root>
  );
}
