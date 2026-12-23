import { Skeleton } from "@/components/ui/skeleton";

export function ProfileFormSkeleton() {
  return (
    <div className="grid gap-8 rounded-[18px] border border-line bg-surface p-4 shadow-card sm:p-6">
      <div className="flex items-center gap-5">
        <Skeleton className="size-20 shrink-0 rounded-full" />
        <div className="grid gap-2">
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
      <div className="grid gap-5">
        <div className="grid gap-2">
          <Skeleton className="h-3.5 w-12" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="grid gap-2">
          <Skeleton className="h-3.5 w-10" />
          <Skeleton className="h-28 w-full" />
        </div>
      </div>
    </div>
  );
}
