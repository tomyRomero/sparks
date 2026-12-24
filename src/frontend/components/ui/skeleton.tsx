import { cn } from "@/lib/utils";
import { PageTop } from "./page-top";
import { ScrollToTop } from "./scroll-to-top";

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-wait rounded-word bg-say", className)} />;
}

/** For a route's loading.tsx. Starts at the top, since Next.js scrolls up for some loading screens but not others. */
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
