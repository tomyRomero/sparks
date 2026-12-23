import { PageSkeleton } from "@/components/ui/skeleton";
import { Wall } from "@/components/wall/wall";
import { WallBar } from "@/components/wall/wall-bar";
import { HungSkeleton, WallHeadSkeleton } from "@/components/wall/wall-skeletons";

/**
 * Sits above [username] because a loading file can't cover its own
 * segment's layout, and that layout fetches the profile.
 */
export default function WallLoading() {
  return (
    <Wall>
      <PageSkeleton label="Loading the wall">
        <WallBar back="/" />
        <WallHeadSkeleton />
        <HungSkeleton />
      </PageSkeleton>
    </Wall>
  );
}
