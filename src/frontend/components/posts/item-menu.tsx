"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useRef } from "react";
import { menuContentStyle, menuDangerItemStyle, menuItemStyle } from "@/components/ui/menu";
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
          "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-raised hover:text-ink data-[state=open]:bg-raised",
          className,
        )}
      >
        <Ellipsis className="size-4" aria-hidden />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={4}
          className={menuContentStyle}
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
          <Menu.Item className={menuItemStyle} onSelect={() => (chosen.current = onEdit)}>
            <Pencil className="size-4" aria-hidden /> Edit
          </Menu.Item>
          <Menu.Item className={menuDangerItemStyle} onSelect={() => (chosen.current = onDelete)}>
            <Trash2 className="size-4" aria-hidden /> Delete
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
