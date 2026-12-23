import * as Menu from "@radix-ui/react-dropdown-menu";
import { cn } from "@/lib/utils";
import { CheckIcon } from "./icons";

/** Hangs from its button on a computer; on a phone it rises from the foot like any window. */
export function MenuContent({ className, children, ...props }: React.ComponentProps<typeof Menu.Content>) {
  return (
    <Menu.Portal>
      <Menu.Content
        align="end"
        sideOffset={6}
        collisionPadding={16}
        data-menu
        className={cn(
          "z-40 overflow-y-auto window outline-none max-md:max-h-[calc(100dvh-40px)] max-md:animate-rise max-md:rounded-t-window max-md:px-gutter max-md:pt-3.5 max-md:pb-7.5 max-md:shadow-[0_0_0_100vmax_var(--veil)]",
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

/** A row of a menu, whichever Radix item it dresses. */
export const menuRowStyle =
  "relative flex h-form w-full cursor-pointer items-center gap-3.5 text-[17px] font-semibold outline-none select-none before:absolute before:inset-y-0.5 before:-inset-x-2.5 before:-z-10 before:rounded-2xl data-highlighted:before:bg-say [&_svg]:size-[23px]";

export function MenuItem({
  danger = false,
  className,
  ...props
}: React.ComponentProps<typeof Menu.Item> & { danger?: boolean }) {
  return <Menu.Item className={cn(menuRowStyle, "isolate", danger && "text-like", className)} {...props} />;
}

export function MenuLabel({ className, ...props }: React.ComponentProps<typeof Menu.Label>) {
  return (
    <Menu.Label
      className={cn("mt-3.5 mb-1 pt-4.5 pb-1 text-[14.5px]/[1.4] font-semibold text-soft first:mt-0.5", className)}
      {...props}
    />
  );
}

/** The tick at the end of the row that's on. */
export function MenuTick() {
  return (
    <Menu.ItemIndicator className="ml-auto text-blue">
      <CheckIcon />
    </Menu.ItemIndicator>
  );
}
