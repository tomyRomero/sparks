import * as Menu from "@radix-ui/react-dropdown-menu";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { CheckIcon } from "./icons";

/** Runs the choice only once the menu's button has the focus back. A window it opens returns the focus there. */
export function useMenuChoice() {
  const trigger = useRef<HTMLButtonElement>(null);
  const chosen = useRef<(() => void) | null>(null);
  return {
    trigger,
    choose: (act: () => void) => () => void (chosen.current = act),
    onCloseAutoFocus(event: Event) {
      const act = chosen.current;
      if (!act) return;
      chosen.current = null;
      event.preventDefault();
      trigger.current?.focus();
      act();
    },
  };
}

/** Hangs from its button on a computer, and rises from the foot of a phone. */
export function MenuContent({ className, children, ...props }: React.ComponentProps<typeof Menu.Content>) {
  return (
    <Menu.Portal>
      <Menu.Content
        align="end"
        sideOffset={6}
        collisionPadding={16}
        data-menu
        className={cn(
          "z-40 overflow-y-auto menu outline-none max-md:max-h-[calc(100dvh-40px)] max-md:animate-rise max-md:rounded-t-window max-md:px-gutter max-md:pt-3.5 max-md:pb-7.5 max-md:shadow-[0_0_0_100vmax_var(--veil)]",
          "md:max-h-(--radix-dropdown-menu-content-available-height) md:w-66 md:animate-fade md:rounded-ground md:px-4.5 md:py-2.5 md:shadow-menu",
          className,
        )}
        {...props}
      >
        {children}
      </Menu.Content>
    </Menu.Portal>
  );
}

export const menuRowStyle =
  "relative flex h-form w-full cursor-pointer items-center gap-3.5 text-lead font-semibold outline-none select-none before:absolute before:inset-y-0.5 before:-inset-x-2.5 before:-z-10 before:rounded-2xl data-highlighted:before:bg-say [&_svg]:size-[23px]";

export function MenuItem({
  danger = false,
  className,
  ...props
}: React.ComponentProps<typeof Menu.Item> & { danger?: boolean }) {
  return <Menu.Item className={cn(menuRowStyle, "isolate", danger && "text-like", className)} {...props} />;
}

export function MenuLabel({ className, ...props }: React.ComponentProps<typeof Menu.Label>) {
  return (
    <Menu.Label className={cn("mt-3.5 mb-1 pt-4.5 pb-1 text-link text-soft first:mt-0.5", className)} {...props} />
  );
}

export function MenuTick() {
  return (
    <Menu.ItemIndicator className="ml-auto text-blue">
      <CheckIcon />
    </Menu.ItemIndicator>
  );
}
