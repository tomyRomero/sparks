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

/** Loads near the screen, since a long thread has many of these. */
export function Answers({ comment, authorId, className }: AnswersProps) {
  const [near, setNear] = useState(false);
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!place.current || near) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      // On a phone the window over the feed scrolls, not the page, and the margin only counts on what scrolls.
      root: place.current.closest("[role=dialog]"),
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
