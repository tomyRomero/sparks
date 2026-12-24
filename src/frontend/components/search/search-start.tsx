import Link from "next/link";
import { KindSign } from "@/components/objects/kind-sign";
import { ClockIcon, CloseIcon } from "@/components/ui/icons";
import { useViewer } from "@/lib/auth/viewer-provider";
import { kinds } from "@/lib/kinds";
import { forgetSearch, forgetSearches, useRecentSearches } from "@/lib/recent-searches";
import { useHydrated } from "@/lib/use-hydrated";
import { removeWithFocus } from "@/lib/use-return-focus";
import { cn } from "@/lib/utils";

/** Before anything is typed: their recent searches in this browser, and the kinds to browse. */
export function SearchStart({ onSearch }: { onSearch: (term: string) => void }) {
  const viewerId = useViewer()?.id;
  const recent = useRecentSearches(viewerId);
  // Only the browser knows the recent searches. If this didn't wait for them, the kinds would jump down.
  const known = useHydrated();
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-3 px-gutter pt-1.5 md:px-0 wide:mt-6.5 wide:gap-0",
        recent.length > 0 && "wide:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))]",
        !known && "invisible",
      )}
    >
      {recent.length > 0 && (
        <section aria-labelledby="recent-searches" className="wide:pr-14">
          <header className="flex min-h-touch items-center justify-between">
            <h2 id="recent-searches" className="text-section">
              Recent
            </h2>
            <button
              type="button"
              onClick={() => removeWithFocus(() => forgetSearches(viewerId))}
              className="h-touch text-control text-soft hover:text-ink"
            >
              Clear all
            </button>
          </header>
          <ul className="-mx-gutter">
            {recent.map((term) => (
              <li key={term} className="flex items-center">
                <button
                  type="button"
                  onClick={() => onSearch(term)}
                  className="flex min-h-12.5 min-w-0 flex-1 items-center gap-3 pl-gutter text-left text-lead"
                >
                  <ClockIcon className="text-soft" />
                  <span className="truncate">{term}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Remove “${term}” from recent searches`}
                  onClick={() => removeWithFocus(() => forgetSearch(viewerId, term))}
                  className="grid h-12.5 w-12.5 shrink-0 place-items-center text-soft hover:text-ink"
                >
                  <CloseIcon className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="browse-kinds" className={cn("wide:max-w-side", recent.length > 0 && "wide:pl-4")}>
        <header className="flex min-h-touch items-center">
          <h2 id="browse-kinds" className="text-section">
            Browse a kind
          </h2>
        </header>
        <ul className="-mx-2.5 grid grid-cols-5 gap-y-1 pt-1.5">
          {kinds.map(({ kind, label }) => (
            <li key={kind}>
              <Link
                href={`/?kind=${kind}`}
                className="grid justify-items-center gap-2 rounded-2xl py-2 text-by/[1.45] font-medium text-soft hover:bg-say hover:text-ink"
              >
                <KindSign kind={kind} />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
