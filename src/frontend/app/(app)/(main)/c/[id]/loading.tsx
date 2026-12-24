import { OpenCommentSkeleton } from "@/components/comments/comment-skeletons";
import { PageHeader } from "@/components/shell/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function CommentLoading() {
  return (
    <PageSkeleton label="Loading the comment">
      <PageHeader title="Comment" back="/" className="wide:mb-0" />
      <OpenCommentSkeleton />
    </PageSkeleton>
  );
}
