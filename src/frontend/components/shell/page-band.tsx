import { PageTop } from "@/components/ui/page-top";
import { cn } from "@/lib/utils";
import { OfflineStrip } from "./offline-strip";
import { WhosAround } from "./whos-around";

type PageBandProps = {
  /** Below it, on a computer. */
  className?: string;
  headClassName?: string;
  children: React.ReactNode;
};

/** The top of a page: a sticky head on a phone, one band with who's around on a computer. */
export function PageBand({ className, headClassName, children }: PageBandProps) {
  return (
    <>
      <PageTop />
      <OfflineStrip className="max-wide:hidden" />
      {/* As wide as the page, whatever width the page keeps its own content to. */}
      <div
        className={cn(
          "max-wide:contents wide:grid wide:min-h-18.5 wide:w-[min(var(--spacing-page),100vw-21.5rem)] wide:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))] wide:items-center",
          className,
        )}
      >
        <header
          className={cn(
            "sticky top-0 z-20 flex min-h-head items-center gap-1 bg-wall max-wide:in-data-scrolled:shadow-[0_1px_0_var(--line)] wide:relative wide:pr-6",
            headClassName,
          )}
        >
          {children}
        </header>
        <WhosAround />
      </div>
      <OfflineStrip className="wide:hidden" />
    </>
  );
}
