"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { SparkLink } from "@/components/posts/spark-link";
import type { Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { addComment } from "@/lib/queries/talk";
import { useSignalTyping, useTypingOnPost } from "@/lib/realtime/post";
import { places } from "@/lib/unsent-words";
import { cn } from "@/lib/utils";
import { Bubble, TypingBubble } from "./bubble";
import { ReplyField } from "./reply-field";
import { useSnug } from "./use-snug";

/** The end of a spark's talk in a list, live, with a line to join in on. */
export function FeedTalk({ post, className }: { post: Post; className?: string }) {
  const { id, commentCount, lastComments } = post;
  const viewer = useViewer();
  const queryClient = useQueryClient();
  const typing = useTypingOnPost(post);
  const signalTyping = useSignalTyping(id);
  const list = useRef<HTMLUListElement>(null);
  const words = lastComments.map((comment) => comment.id).join();
  useSnug(list, lastComments.map(({ id, body }) => `${id} ${body}`).join());

  // Whatever arrives comes in at the end, which beside a thing may be out of sight.
  const [first] = useState(words);
  const arrived = words !== first;
  useEffect(() => {
    if (arrived || typing) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [arrived, words, typing]);

  const more = commentCount > lastComments.length;
  const known = first.split(",");
  return (
    <div className={cn("flex flex-col wide:[--talk-face:2.375rem]", className)}>
      <ul ref={list} className="grid min-h-0 flex-1 slide content-start gap-2 overflow-y-auto">
        <li className={cn("text-link text-soft", !more && "hidden @feed:block")}>
          {commentCount === 0 ? (
            <span className="flex h-10 items-center">No comments yet</span>
          ) : (
            <SparkLink
              post={post}
              toTalk
              className="-mt-1.5 -mb-2 ml-10.5 inline-flex h-touch items-center hover:text-ink @feed:m-0 @feed:h-10"
            >
              {more
                ? `See all ${commentCount} comments`
                : commentCount === 1
                  ? "1 comment"
                  : `${commentCount} comments`}
            </SparkLink>
          )}
        </li>
        {lastComments.map(({ id: commentId, author, body }) => (
          <li key={commentId}>
            <Bubble
              from={author}
              mine={author.id === viewer?.id}
              isAuthor={author.id === post.author.id}
              arriving={!known.includes(String(commentId))}
            >
              {body}
            </Bubble>
          </li>
        ))}
        {typing && (
          <li>
            <TypingBubble from={typing} />
          </li>
        )}
      </ul>
      <ReplyField
        place={places.comment(id)}
        label="Say something about it"
        placeholder={commentCount > 0 ? "Say something" : "Be the first to say something"}
        onSend={(body) => addComment(queryClient, id, body)}
        onTyping={signalTyping}
        className="mt-2.5"
      />
    </div>
  );
}
