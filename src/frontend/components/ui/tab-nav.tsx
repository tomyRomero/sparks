import Link from "next/link";
import { cn } from "@/lib/utils";

export type Tab = { href: string; label: string; current: boolean; count?: number };

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** The row tabs stand in, on a hairline the current one's underline covers. Wide rows scroll under a finger. */
export const tabRowStyle =
  "slide flex h-12 items-center gap-5.5 px-gutter whitespace-nowrap shadow-[inset_0_-1px_0_var(--line)] md:px-0";

/** One tab of the row, underlined when it's the current one. */
export function tabStyle(current: boolean) {
  return cn(
    "relative inline-flex h-12 shrink-0 items-center gap-1.5 text-[17px] before:absolute before:-inset-x-2.75 before:inset-y-0",
    current ? "font-heavy shadow-[inset_0_-3px_0_var(--ink)]" : "font-semibold text-soft hover:text-ink",
  );
}

/** How many a tab holds, shortened past a thousand ("1.2K"). */
export function TabCount({ count }: { count: number }) {
  return <span className="text-[15px] font-medium text-soft">{compact.format(count)}</span>;
}

export function TabNav({ label, tabs }: { label: string; tabs: Tab[] }) {
  return (
    <nav aria-label={label} className="mb-2 wide:mb-3">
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
