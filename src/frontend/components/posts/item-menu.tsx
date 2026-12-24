"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { BinIcon, EditIcon, MoreIcon } from "@/components/ui/icons";
import { MenuContent, MenuItem, useMenuChoice } from "@/components/ui/menu";
import { cn } from "@/lib/utils";

type ItemMenuProps = {
  /** What the menu is for, as a screen reader hears the button: "Spark options". */
  label: string;
  onEdit: () => void;
  onDelete: () => void;
  className?: string;
};

export function ItemMenu({ label, onEdit, onDelete, className }: ItemMenuProps) {
  const { trigger, choose, onCloseAutoFocus } = useMenuChoice();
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
      <MenuContent onCloseAutoFocus={onCloseAutoFocus}>
        <MenuItem onSelect={choose(onEdit)}>
          <EditIcon /> Edit
        </MenuItem>
        <MenuItem danger onSelect={choose(onDelete)}>
          <BinIcon /> Delete
        </MenuItem>
      </MenuContent>
    </Menu.Root>
  );
}
