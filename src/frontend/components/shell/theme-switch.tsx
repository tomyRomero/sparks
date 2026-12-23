"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { useId } from "react";
import { type Theme, themes, toTheme } from "@/lib/preferences";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const looks: Record<Theme, { label: string; drawing: React.ReactNode }> = {
  system: {
    label: "System",
    drawing: <path d="M22 4a14 14 0 0 1 0 28zM22 4a14 14 0 1 0 0 28V29a11 11 0 1 1 0-22z" />,
  },
  light: {
    label: "Light",
    drawing: (
      <>
        <circle cx="22" cy="18" r="7.5" />
        <path
          d="M22 2.5v4M22 29.5v4M6.5 18h4M33.5 18h4M11 7l2.9 2.9M30.1 26.1 33 29M11 29l2.9-2.9M30.1 9.9 33 7"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  dark: { label: "Dark", drawing: <path d="M20.5 4.2a14 14 0 1 0 14.8 18.6A12 12 0 0 1 20.5 4.2z" /> },
};

const lookStyle = "relative grid w-21 cursor-pointer justify-items-center gap-2 rounded-word py-2 text-[13.5px]/[1.4]";
const lookColor = (current: boolean) =>
  current ? "font-heavy text-blue" : "font-medium text-soft hover:text-ink data-highlighted:text-ink";

/** Light, dark, or whatever the device says. Radio buttons, so arrow keys move between the three. */
export function ThemeSwitch({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const name = useId();
  return (
    <fieldset className={cn("-ml-3.5 flex", className)}>
      <legend className="sr-only">Theme</legend>
      {themes.map((value) => (
        <label
          key={value}
          className={cn(
            lookStyle,
            lookColor(theme === value),
            "has-focus-visible:outline-3 has-focus-visible:outline-blue",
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
          <Look theme={value} />
        </label>
      ))}
    </fieldset>
  );
}

/** The same three as rows of a menu, which stays open: the page behind it answers. */
export function ThemeRows() {
  const { theme, setTheme } = useTheme();
  return (
    <Menu.RadioGroup
      aria-label="Theme"
      value={theme}
      onValueChange={(value) => setTheme(toTheme(value))}
      className="mt-1.5 mb-2.5 flex"
    >
      {themes.map((value) => (
        <Menu.RadioItem
          key={value}
          value={value}
          onSelect={(event) => event.preventDefault()}
          className={cn(
            lookStyle,
            lookColor(theme === value),
            "outline-none focus-visible:outline-3 focus-visible:outline-blue",
          )}
        >
          <Look theme={value} />
        </Menu.RadioItem>
      ))}
    </Menu.RadioGroup>
  );
}

function Look({ theme }: { theme: Theme }) {
  const { label, drawing } = looks[theme];
  return (
    <>
      <svg viewBox="0 0 44 36" aria-hidden fill="currentColor" className="h-8.25 w-10">
        {drawing}
      </svg>
      {label}
    </>
  );
}
