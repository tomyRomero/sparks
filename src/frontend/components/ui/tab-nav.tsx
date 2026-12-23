import Link from "next/link";
import { shortCount } from "@/lib/text";
import { cn } from "@/lib/utils";

export type Tab = { href: string; label: string; current: boolean; count?: number };

/** The row tabs stand in, on a hairline the current one's underline covers. Wide rows scroll under a finger. */
export const tabRowStyle =
  "slide flex h-12 items-center gap-5.5 px-gutter whitespace-nowrap shadow-[inset_0_-1px_0_var(--line)] md:px-0";

/** One tab of the row, underlined when it's the current one. */
export function tabStyle(current: boolean) {
  return cn(
    "relative inline-flex h-12 shrink-0 items-baseline gap-1.5 text-lead/12 before:absolute before:-inset-x-2.75 before:inset-y-0",
    current ? "font-heavy shadow-[inset_0_-3px_0_var(--ink)]" : "font-semibold text-soft hover:text-ink",
  );
}

/** How many a tab holds. */
export function TabCount({ count }: { count: number }) {
  return <span className="text-label/12 font-medium text-soft">{shortCount(count)}</span>;
}

type TabNavProps = { label: string; tabs: Tab[]; className?: string };

export function TabNav({ label, tabs, className }: TabNavProps) {
  return (
    <nav aria-label={label} className={cn("mb-2 wide:mb-3", className)}>
      <ul className={tabRowStyle}>
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              // Switching tabs keeps your place on the page.
              scroll={false}
              aria-current={tab.current ? "page" : undefined}
              className={tabStyle(tab.current)}
            >
              {tab.label}
              {tab.count !== undefined && <TabCount count={tab.count} />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
