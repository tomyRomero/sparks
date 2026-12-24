import { PageSkeleton } from "@/components/ui/skeleton";
import { CommentsSkeleton } from "@/components/wall/wall-skeletons";

export default function CommentsLoading() {
  return (
    <PageSkeleton inPlace label="Loading comments">
      <CommentsSkeleton />
    </PageSkeleton>
  );
}
