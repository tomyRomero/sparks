"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import { ThemeRows } from "@/components/shell/theme-switch";
import { MoreIcon, SettingsIcon, SignOutIcon } from "@/components/ui/icons";
import { MenuContent, MenuItem } from "@/components/ui/menu";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { cn } from "@/lib/utils";
import { wallButtonStyle } from "./wall-bar";

/** What only the wall's owner has to do here. */
export function WallMenu() {
  const { signingOut, signOut, question } = useSignOut();
  return (
    <>
      <Menu.Root modal={false}>
        <Menu.Trigger
          aria-label="More"
          disabled={signingOut}
          className={cn("grid size-control place-items-center rounded-full", wallButtonStyle)}
        >
          <MoreIcon />
        </Menu.Trigger>
        <MenuContent>
          <MenuItem asChild>
            <Link href="/settings/profile">
              <SettingsIcon /> Settings
            </Link>
          </MenuItem>
          <ThemeRows />
          <MenuItem onSelect={signOut}>
            <SignOutIcon /> Sign out
          </MenuItem>
        </MenuContent>
      </Menu.Root>
      {question}
    </>
  );
}
