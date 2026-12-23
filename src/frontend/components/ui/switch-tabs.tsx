import { TabCount, tabStyle } from "./tab-nav";

type SwitchTabsProps<T extends string> = {
  label: string;
  current: T;
  tabs: readonly { value: T; label: string; href: string; count?: number }[];
  /** Left out while the list loads, when they're only links. */
  onChange?: (value: T) => void;
};

/** Tabs over one list. They're real links, so a new tab or a copied link works; a plain click switches in place. */
export function SwitchTabs<T extends string>({ label, current, tabs, onChange }: SwitchTabsProps<T>) {
  return (
    <nav aria-label={label}>
      <ul className="flex gap-5.5">
        {tabs.map(({ value, label: name, href, count }) => (
          <li key={value}>
            <a
              href={href}
              aria-current={value === current ? "page" : undefined}
              onClick={(event) => {
                const plain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
                if (!onChange || !plain) return;
                event.preventDefault();
                onChange(value);
              }}
              className={tabStyle(value === current)}
            >
              {name}
              {count !== undefined && <TabCount count={count} />}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
