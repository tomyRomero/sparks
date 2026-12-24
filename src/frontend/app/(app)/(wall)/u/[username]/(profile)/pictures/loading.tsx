import { PageSkeleton } from "@/components/ui/skeleton";
import { CloseSkeleton } from "@/components/wall/wall-skeletons";

export default function PicturesLoading() {
  return (
    <PageSkeleton inPlace label="Loading pictures">
      <CloseSkeleton />
    </PageSkeleton>
  );
}
