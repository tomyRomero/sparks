import { PageSkeleton } from "@/components/ui/skeleton";
import { CloseSkeleton } from "@/components/wall/wall-skeletons";

export default function LikesLoading() {
  return (
    <PageSkeleton inPlace label="Loading likes">
      <CloseSkeleton />
    </PageSkeleton>
  );
}
