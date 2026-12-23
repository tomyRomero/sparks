import { PageSkeleton } from "@/components/ui/skeleton";
import { HungSkeleton } from "@/components/wall/wall-skeletons";

export default function SparksLoading() {
  return (
    <PageSkeleton inPlace label="Loading sparks">
      <HungSkeleton />
    </PageSkeleton>
  );
}
