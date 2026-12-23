import { TabCount, tabStyle } from "@/components/ui/tab-nav";
import type { SearchCounts } from "@/lib/api/types";
import { type SearchState, type SearchTab, searchHref } from "@/lib/search";

type SearchTabsProps = {
  search: SearchState;
  counts: SearchCounts | undefined;
  onChange: (tab: SearchTab) => void;
};

/** Real links, so a new tab or a copied link works; a plain click switches in place. */
export function SearchTabs({ search, counts, onChange }: SearchTabsProps) {
  const tabs = [
    { value: "sparks", label: "Sparks", count: counts?.sparks },
    { value: "members", label: "People", count: counts?.members },
  ] as const;
  return (
    <nav aria-label="Results">
      <ul className="flex gap-5.5">
        {tabs.map(({ value, label, count }) => {
          const current = value === search.tab;
          return (
            <li key={value}>
              <a
                href={searchHref({ ...search, tab: value })}
                aria-current={current ? "page" : undefined}
                onClick={(event) => {
                  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  onChange(value);
                }}
                className={tabStyle(current)}
              >
                {label}
                {count !== undefined && <TabCount count={count} />}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
