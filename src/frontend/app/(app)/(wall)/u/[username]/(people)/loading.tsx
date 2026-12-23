import { PageSkeleton } from "@/components/ui/skeleton";
import { PeopleSkeleton } from "@/components/wall/wall-skeletons";

export default function PeopleLoading() {
  return (
    <PageSkeleton inPlace label="Loading members">
      <PeopleSkeleton />
    </PageSkeleton>
  );
}
