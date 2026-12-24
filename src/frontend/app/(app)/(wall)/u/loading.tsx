import { PageSkeleton } from "@/components/ui/skeleton";
import { Wall } from "@/components/wall/wall";
import { WallOnItsWay } from "@/components/wall/wall-on-its-way";

/**
 * Sits above [username] because a loading file can't cover its own
 * segment's layout, and that layout fetches the profile.
 */
export default function WallLoading() {
  return (
    <Wall>
      <PageSkeleton label="Loading the wall">
        <WallOnItsWay />
      </PageSkeleton>
    </Wall>
  );
}
