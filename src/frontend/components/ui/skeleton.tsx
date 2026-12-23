import { cn } from "@/lib/utils";
import { PageTop } from "./page-top";
import { ScrollToTop } from "./scroll-to-top";

/** The shape of something still on its way: a line of text, a face, a picture. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-wait rounded-word bg-say", className)} />;
}

/**
 * A route's loading.tsx: the page's skeleton and a screen reader status. A new page's skeleton starts at the top: Next.js scrolls up
 * for some loading screens but not others (a spark's, a profile's), which
 * would leave one scrolled down to wherever the last page was until the page
 * itself arrived. A tab's skeleton within a page keeps the reader's place.
 */
export function PageSkeleton({
  label,
  inPlace = false,
  className,
  children,
}: {
  label: string;
  /** A tab's skeleton, below the page's own header: the page doesn't scroll. */
  inPlace?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      {inPlace ? <PageTop /> : <ScrollToTop />}
      <div aria-busy="true" className={className}>
        <p role="status" className="sr-only">
          {label}
        </p>
        {children}
      </div>
    </>
  );
}
