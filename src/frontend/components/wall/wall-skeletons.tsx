import { PersonRows } from "@/components/profile/person-row";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { EditWall, WallFace } from "./wall-head";
import {
  closeStyle,
  hungStyle,
  peopleStyle,
  saidStyle,
  wallHeadStyle,
  wallNameStyle,
  wallWordsStyle,
} from "./wall-styles";

/** What's on its way, in the paper everything on a wall is made of. */
function Shape({ className }: { className: string }) {
  return <Skeleton className={cn("max-w-full bg-say/75", className)} />;
}

type WallHeadSkeletonProps = {
  /** Whose wall it is, where that's known. */
  member: UserSummary | undefined;
};

/** The head, each row as tall as the one it stands for, so what hangs below doesn't move. */
export function WallHeadSkeleton({ member }: WallHeadSkeletonProps) {
  return (
    <div className={wallHeadStyle}>
      {member ? <WallFace member={member} /> : <Shape className="size-24 rounded-full" />}
      <div className={wallWordsStyle}>
        {member ? (
          <p className={wallNameStyle}>{member.displayName}</p>
        ) : (
          <Shape className="mt-4 h-9.5 w-52.5 md:mt-0 md:h-12" />
        )}
        <div className={cn(wallWordsStyle, "mt-2.25 h-12 content-around wide:h-6")}>
          <Shape className="h-4 w-67.5" />
          <Shape className="h-4 w-40 wide:hidden" />
        </div>
        <div className="mt-1.5 flex h-touch items-center gap-4.5 md:mt-1">
          {["w-24", "w-22", "w-14"].map((width) => (
            <Shape key={width} className={`h-4 ${width}`} />
          ))}
        </div>
        <div className="flex h-5 items-center">
          <Shape className="h-3.5 w-36" />
        </div>
      </div>
      <div className="mt-4.5 *:min-w-31 md:mt-0">
        {member ? <EditWall /> : <Shape className="h-control rounded-full" />}
      </div>
    </div>
  );
}

export function HungSkeleton() {
  return (
    <div aria-hidden className={cn(hungStyle, "animate-appear")}>
      <Shape className="h-93.75 w-62.5" />
      <Shape className="size-67.5" />
      <Shape className="h-67.5 w-95" />
    </div>
  );
}

export function CloseSkeleton() {
  return (
    <div aria-hidden className={cn(closeStyle, "animate-appear")}>
      {["aspect-2/3", "aspect-square", "aspect-5/6", "aspect-3/2"].map((shape) => (
        <Shape key={shape} className={shape} />
      ))}
    </div>
  );
}

export function CommentsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden className={cn(saidStyle, "animate-appear")}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="grid grid-cols-[var(--mini)_minmax(0,1fr)] items-center gap-x-3">
          <Shape className="aspect-square" />
          <Shape className="h-4 w-40" />
          <Shape className="col-start-2 mt-2 h-22 w-72 rounded-bubble" />
        </div>
      ))}
    </div>
  );
}

const rows = [
  ["w-35", "w-19/25"],
  ["w-27.5", "w-3/5"],
  ["w-42.5", "w-21/25"],
  ["w-30", "w-11/20"],
  ["w-37.5", "w-7/10"],
  ["w-25", "w-2/3"],
];

export function PeopleSkeleton() {
  return (
    <PersonRows aria-hidden className={cn(peopleStyle, "animate-appear")}>
      {rows.map(([name, bio]) => (
        <li key={name} className="flex items-center gap-2.75 wide:h-22">
          <Shape className="size-11.5 shrink-0 rounded-full wide:size-12.5" />
          <div className="grid flex-1 gap-1.75 py-0.75">
            <Shape className={`h-3.5 ${name}`} />
            <Shape className={`h-3 ${bio}`} />
            <Shape className="h-3 w-2/5" />
          </div>
        </li>
      ))}
    </PersonRows>
  );
}
