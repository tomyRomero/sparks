"use client";

import { useRef } from "react";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import type { Comment } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { bubbleStyle, talkFace } from "./bubble";
import { useSnug } from "./use-snug";

/** What a comment answers, and the way up to it. */
export function UpperComment({ comment: { id, author, body } }: { comment: Comment }) {
  const place = useRef<HTMLDivElement>(null);
  useSnug(place, body);
  return (
    <div ref={place} className="max-w-153 px-gutter pb-5 md:px-0 wide:pb-5.5 wide:[--talk-face:2.375rem]">
      <IntentLink
        href={`/c/${id}`}
        className="grid grid-cols-[var(--talk-face)_minmax(0,auto)] justify-start gap-x-2 rounded-bubble"
      >
        <Avatar name={author.displayName} src={author.avatarUrl} size={38} className={cn("block", talkFace)} />
        <span data-snug className={cn(bubbleStyle, "bg-say text-balance")}>
          <span className="sr-only">In answer to </span>
          <span className="block text-by">{author.displayName}</span>
          <span className="line-clamp-4 whitespace-pre-line">{body}</span>
        </span>
      </IntentLink>
    </div>
  );
}
