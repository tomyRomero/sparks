import { ComposerSkeleton } from "@/components/compose/composer-skeleton";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function CreateLoading() {
  return (
    <PageSkeleton label="Loading the composer" className="flex flex-1 flex-col">
      <ComposerSkeleton />
    </PageSkeleton>
  );
}
