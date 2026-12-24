"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import { MadeBy } from "@/components/shell/made-by";
import { ThemeRows } from "@/components/shell/theme-switch";
import { LockIcon, MoreIcon, SettingsIcon, SignOutIcon } from "@/components/ui/icons";
import { MenuContent, MenuItem, useMenuChoice } from "@/components/ui/menu";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { cn } from "@/lib/utils";
import { wallButtonStyle } from "./wall-bar";

export function WallMenu() {
  const { signingOut, signOut, question } = useSignOut();
  const { trigger, choose, onCloseAutoFocus } = useMenuChoice();
  return (
    <>
      <Menu.Root modal={false}>
        <Menu.Trigger
          ref={trigger}
          aria-label="More"
          disabled={signingOut}
          className={cn("grid size-control place-items-center rounded-full", wallButtonStyle)}
        >
          <MoreIcon />
        </Menu.Trigger>
        <MenuContent onCloseAutoFocus={onCloseAutoFocus}>
          <MenuItem asChild>
            <Link href="/settings/profile">
              <SettingsIcon /> Settings
            </Link>
          </MenuItem>
          <MenuItem asChild>
            <Link href="/settings/account">
              <LockIcon /> Password and devices
            </Link>
          </MenuItem>
          <ThemeRows />
          <MenuItem onSelect={choose(signOut)}>
            <SignOutIcon /> Sign out
          </MenuItem>
          <Menu.Item asChild>
            <MadeBy className="wide:hidden" />
          </Menu.Item>
        </MenuContent>
      </Menu.Root>
      {question}
    </>
  );
}
