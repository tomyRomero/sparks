"use client";

import { useEffect, useRef, useState } from "react";
import type { Comment } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { cn } from "@/lib/utils";
import { CommentList } from "./comment-list";
import { BubbleSkeleton } from "./comment-skeletons";

type AnswersProps = {
  comment: Comment;
  authorId?: number;
  className?: string;
};

/** What was answered to a comment, fetched as it comes near the screen: a long talk has many of these. */
export function Answers({ comment, authorId, className }: AnswersProps) {
  const [near, setNear] = useState(false);
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!place.current || near) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: "400px",
    });
    observer.observe(place.current);
    return () => observer.disconnect();
  }, [near]);

  return (
    <div ref={place} className={cn("min-w-0", className)}>
      {near ? (
        <CommentList
          path={`/comments/${comment.id}/replies`}
          queryKey={queryKeys.replies(comment.id)}
          authorId={authorId}
          answers
        />
      ) : (
        <BubbleSkeleton />
      )}
    </div>
  );
}
