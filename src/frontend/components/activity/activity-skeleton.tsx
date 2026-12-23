import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { activityRowStyle } from "./activity-row";

const rows = [
  { who: "w-4/5 wide:w-90", when: "w-20", said: "w-60" },
  { who: "w-3/5 wide:w-70", when: "w-24" },
  { who: "w-4/5 wide:w-96", when: "w-22", said: "w-52" },
  { who: "w-2/3 wide:w-80", when: "w-20" },
];

/** Activity on its way, below its tabs. */
export function ActivitySkeleton() {
  return (
    <div aria-hidden className="animate-appear px-gutter md:px-0">
      <Skeleton className="mt-5 mb-2.5 h-3 w-26 wide:mt-6 wide:mb-3" />
      {rows.map(({ who, when, said }) => (
        <div key={who} className={activityRowStyle}>
          <Skeleton className="size-11.5 rounded-full wide:size-12.5" />
          <span className="grid content-start gap-2 pt-1.5">
            <Skeleton className={cn("h-3.5", who)} />
            <Skeleton className={cn("h-3", when)} />
          </span>
          <Skeleton className="size-14 rounded-xl wide:row-span-2 wide:size-18" />
          {said && <Skeleton className={cn("col-start-2 mt-2 h-10 rounded-bubble", said)} />}
        </div>
      ))}
    </div>
  );
}
