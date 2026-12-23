"use client";

import { type LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { useId } from "react";
import type { Theme } from "@/lib/preferences";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const themeOptions: readonly { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** Radio buttons, so arrow keys move between the three. */
export function ThemeSwitch({ withLabels = false, className }: { withLabels?: boolean; className?: string }) {
  const { theme, setTheme } = useTheme();
  const name = useId();
  return (
    <fieldset className={cn("inline-flex rounded-full bg-say p-1", className)}>
      <legend className="sr-only">Theme</legend>
      {themeOptions.map(({ value, label, icon: Icon }) => (
        <label
          key={value}
          title={withLabels ? undefined : label}
          className={cn(
            "relative inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-soft before:absolute before:inset-x-0 before:-inset-y-1 hover:text-ink",
            "has-checked:bg-wall has-checked:text-ink",
            "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue",
            withLabels ? "flex-1 px-3 text-[15px] font-medium" : "w-9",
          )}
        >
          <input
            type="radio"
            name={name}
            value={value}
            checked={theme === value}
            onChange={() => setTheme(value)}
            className="sr-only"
          />
          <Icon className="size-4" aria-hidden />
          <span className={withLabels ? undefined : "sr-only"}>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
