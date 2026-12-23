"use client";

import { useRef } from "react";
import { FeedTalk } from "@/components/comments/feed-talk";
import { useArrival } from "@/components/compose/use-compose";
import { groundOf } from "@/components/objects/spark";
import type { Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { kindInfo } from "@/lib/kinds";
import { useWatchPost } from "@/lib/realtime/post";
import { cn } from "@/lib/utils";
import { PostActions } from "./post-actions";
import { SparkBy } from "./spark-by";
import { SparkEnd } from "./spark-end";
import { SparkThing } from "./spark-thing";
import { Drafted, FeedWords, IdeaLine, isPlain } from "./spark-words";

type FeedPostProps = {
  post: Post;
  /** Load the picture straight away: it's likely the largest thing on screen. */
  eager?: boolean;
};

// Where each part goes once the talk stands beside the thing. Stacked, they follow one another.
const rows = {
  by: "@feed:row-start-1",
  idea: "@feed:row-start-2",
  thing: "@feed:row-start-3",
  actions: "@feed:row-start-4",
  below: "@feed:row-start-5",
  drafted: "@feed:row-start-6",
};
const beside =
  "@feed:col-start-2 @feed:row-start-3 @feed:mt-3 @feed:self-stretch @feed:rounded-r-ground @feed:beside @feed:contain-size";
const besideWords =
  "@feed:col-start-2 @feed:row-[1/span_6] @feed:mt-0 @feed:rounded-ground @feed:bg-room @feed:[--say:var(--said)]";

/**
 * One spark in a list. What the person typed stands above it in strong ink,
 * and what the AI made of it below, weaker. In a wide enough column its talk
 * stands beside it.
 */
export function FeedPost({ post, eager }: FeedPostProps) {
  const viewer = useViewer();
  const article = useRef<HTMLElement>(null);
  useWatchPost(post.id, article);
  useArrival(post.id, article);
  const plain = isPlain(post);
  const across = !plain && "@feed:col-span-full";
  const { aiPrompt, author } = post;
  return (
    <article
      ref={article}
      aria-label={`${kindInfo(post.kind).label} by ${author.displayName}`}
      style={{ "--ground": groundOf(post) } as React.CSSProperties}
      className="group/spark @container/feed px-gutter md:px-0"
    >
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] items-start @feed:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))]",
          // A long talk beside a short note leaves its room at the foot.
          plain && "@feed:grid-rows-[repeat(5,auto)_1fr]",
        )}
      >
        <SparkBy post={post} className={cn(rows.by, across)}>
          <SparkEnd post={post} />
        </SparkBy>
        {aiPrompt && <IdeaLine prompt={aiPrompt} className={cn("mt-2.5", rows.idea, across)} />}
        {plain ? (
          <FeedWords post={post} className={cn("mt-2.5 text-note @feed:pr-9", rows.thing, aiPrompt && "text-soft")} />
        ) : (
          <>
            {!aiPrompt && <FeedWords post={post} className={cn("mt-2.5 text-idea", rows.idea, across)} />}
            <SparkThing post={post} eager={eager} className={cn("mt-3", rows.thing)} />
          </>
        )}
        <PostActions post={post} plain={plain} className={cn(rows.actions, plain && "@feed:pr-7")} />
        {!plain && aiPrompt && (
          <FeedWords post={post} className={cn("mt-1.5 mb-1.25 text-body text-soft", rows.below)} />
        )}
        {aiPrompt && <Drafted author={author} className={cn("mt-0.5", rows.drafted)} />}
        <FeedTalk
          post={post}
          className={cn(
            "mt-3.5 @feed:px-4 @feed:pt-2 @feed:pb-4",
            plain ? besideWords : beside,
            // No talk and no way to start one: nothing to make room for.
            post.commentCount === 0 && !viewer && "max-@feed:hidden",
          )}
        />
      </div>
    </article>
  );
}
