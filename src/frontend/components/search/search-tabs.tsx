import { SwitchTabs } from "@/components/ui/switch-tabs";
import type { SearchCounts } from "@/lib/api/types";
import { type SearchState, type SearchTab, searchHref } from "@/lib/search";

type SearchTabsProps = {
  search: SearchState;
  counts: SearchCounts | undefined;
  onChange: (tab: SearchTab) => void;
};

export function SearchTabs({ search, counts, onChange }: SearchTabsProps) {
  const href = (tab: SearchTab) => searchHref({ ...search, tab });
  return (
    <SwitchTabs
      label="Results"
      current={search.tab}
      tabs={[
        { value: "sparks", label: "Sparks", href: href("sparks"), count: counts?.sparks },
        { value: "members", label: "People", href: href("members"), count: counts?.members },
      ]}
      onChange={onChange}
    />
  );
}
