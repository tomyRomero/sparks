import { KindSign } from "@/components/objects/kind-sign";
import { Skeleton } from "@/components/ui/skeleton";
import { kinds } from "@/lib/kinds";
import { composerFrame, composerHeading } from "./composer-frame";

/** The composer's shape until the browser has said whether a draft was saved. */
export function ComposerSkeleton() {
  return (
    <div className={composerFrame.form}>
      <header className={composerFrame.head}>
        <h1 className={`${composerHeading} max-@feed:col-start-2`}>New spark</h1>
      </header>
      <div aria-hidden>
        <div className="flex items-center gap-3 px-gutter pt-2.5 @feed:px-6.5 @feed:pt-1.5">
          <Skeleton className="size-11.5 rounded-full" />
          <Skeleton className="h-5 w-48" />
        </div>
        <div className="flex slide px-2.5 pt-4 pb-2 text-soft @feed:grid @feed:grid-cols-5 @feed:gap-y-1 @feed:px-5 @feed:pt-5.5 @feed:pb-0">
          {kinds.map(({ kind, label }) => (
            <span
              key={kind}
              className="grid w-17 shrink-0 justify-items-center gap-2 py-2 text-[13.5px]/[1.46] font-medium @feed:w-auto"
            >
              <KindSign kind={kind} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div aria-hidden className={composerFrame.panel} />
    </div>
  );
}
