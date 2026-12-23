"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { ReplyField } from "@/components/comments/reply-field";
import { SignInToTalk } from "@/components/comments/sign-in-to-talk";
import { Thread } from "@/components/comments/thread";
import { groundOf } from "@/components/objects/spark";
import { EditForm } from "@/components/ui/edit-form";
import { api } from "@/lib/api/client";
import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { kindInfo } from "@/lib/kinds";
import { limits } from "@/lib/limits";
import { updateCachedPost } from "@/lib/queries/cache";
import { useLike } from "@/lib/queries/likes";
import { addComment } from "@/lib/queries/talk";
import { useSignalTyping, useWatchPost } from "@/lib/realtime/post";
import { besideText, caption, isTitled } from "@/lib/spark-text";
import { isWritten, places } from "@/lib/unsent-words";
import { cn } from "@/lib/utils";
import { OpenThing } from "./open-thing";
import { PostActions } from "./post-actions";
import { SparkBy } from "./spark-by";
import { SparkEnd } from "./spark-end";
import { Drafted, IdeaLine, isPlain } from "./spark-words";

type OpenSparkProps = {
  post: Post;
  /** The first of its comments, when the server rendered them. */
  comments?: CursorPage<Comment>;
  /** Open it with its words ready to change. */
  startEditing?: boolean;
  onDeleted: () => void;
  /** What leads away from it, before its byline and after. */
  back?: React.ReactNode;
  close?: React.ReactNode;
};

/** The frame an open spark fills: its talk stands beside the thing once this is wide enough. */
export const openSparkFrame = "@container/spark flex flex-col";

// Beside the thing: a byline, words that scroll, and a line to write in. Until then, one column.
const layout = {
  frame: "@feed:grid @feed:min-h-0 @feed:grid-cols-[minmax(0,1fr)_26.5rem] @feed:grid-rows-[auto_minmax(0,1fr)_auto]",
  head: "@feed:static @feed:col-start-2 @feed:h-21 @feed:shadow-none",
  thing: "@feed:col-start-1 @feed:row-[1/-1] @feed:h-full",
  body: "@feed:col-start-2 @feed:row-start-2 @feed:overflow-y-auto",
  foot: "@feed:relative @feed:col-start-2 @feed:row-start-3 @feed:pt-3 @feed:pr-5.5 @feed:pb-4.5",
};

/**
 * One spark with everything said under it. What the person typed is in strong
 * ink; what the AI made of it is weaker. It fills whatever holds it: a page,
 * or the window over a feed.
 */
export function OpenSpark({ post, comments, startEditing = false, onDeleted, back, close }: OpenSparkProps) {
  const viewer = useViewer();
  const queryClient = useQueryClient();
  const like = useLike({ kind: "post", id: post.id }, { liked: post.likedByMe, likeCount: post.likeCount });
  const signalTyping = useSignalTyping(post.id);
  useWatchPost(post.id);
  const [editing, setEditing] = useState(() => startEditing || isWritten(places.sparkEdit(post.id)));
  const body = useRef<HTMLDivElement>(null);
  const plain = isPlain(post);

  async function save(words: string) {
    const updated = await api<Post>(`/posts/${post.id}`, { method: "PATCH", json: { body: words } });
    updateCachedPost(queryClient, post.id, () => updated);
  }

  const words = editing ? (
    <EditForm
      place={places.sparkEdit(post.id)}
      label="Edit your spark"
      words={post.body}
      titled={isTitled(post.kind)}
      maxLength={limits.postBodyMax}
      onSave={save}
      onClose={() => setEditing(false)}
      className="mt-3 @feed:mt-1"
    />
  ) : (
    <Words post={post} />
  );
  const actions = (
    <PostActions
      post={post}
      plain={plain}
      onTalk={() => body.current?.querySelector("#comments")?.scrollIntoView({ block: "start" })}
      className={
        plain
          ? "md:mt-3.5"
          : "@feed:order-1 @feed:mt-3.5 @feed:items-center @feed:pl-0 @feed:[--deeds:0rem] @feed:[--faces:0rem]"
      }
    />
  );
  return (
    <article
      aria-label={`${kindInfo(post.kind).label} by ${post.author.displayName}`}
      style={{ "--ground": groundOf(post) } as React.CSSProperties}
      className={cn(
        "flex flex-1 flex-col",
        // One line to write in at a time.
        "has-[[data-closes]]:[&>footer]:hidden",
        !plain && layout.frame,
      )}
    >
      <header
        className={cn(
          "sticky top-0 z-10 flex h-15.5 shrink-0 items-center gap-2.5 bg-wall px-(--side) shadow-[0_1px_0_var(--line)] md:h-21 md:shadow-none",
          !plain && layout.head,
        )}
      >
        {back}
        <SparkBy post={post} size={[40, 46]} className="flex-1">
          <SparkEnd post={post} onEdit={() => setEditing(true)} onDeleted={onDeleted} />
        </SparkBy>
        {close}
      </header>
      {!plain && <OpenThing post={post} onDoubleTap={like.like} className={layout.thing} />}
      <div ref={body} className={cn("flex flex-col px-(--side) pb-6", plain ? "pt-1" : layout.body)}>
        {plain && words}
        {actions}
        {!plain && words}
        <Thread post={post} initial={comments} className={cn("mt-5", plain ? "md:mt-4" : "@feed:order-2 @feed:mt-4")} />
      </div>
      <footer
        data-foot
        className={cn(
          "fade-above sticky bottom-0 z-10 mt-auto bg-wall px-(--side) pt-2.25 pb-5 shadow-[0_-1px_0_var(--line)]",
          !plain && layout.foot,
        )}
      >
        {viewer ? (
          <ReplyField
            place={places.comment(post.id)}
            label="Say something about it"
            placeholder={post.commentCount > 0 ? "Say something" : "Be the first to say something"}
            onSend={(said) => addComment(queryClient, post.id, said)}
            onTyping={signalTyping}
          />
        ) : (
          <SignInToTalk>Sign in to say something</SignInToTalk>
        )}
      </footer>
    </article>
  );
}

function textStyle({ kind, imageUrl }: Post) {
  if (kind === "movieScript") return "mt-2.25 font-script text-script";
  if (kind !== "regular") return "mt-2.25 text-lead text-pretty";
  return cn("mt-2.5 text-note text-balance", !imageUrl && "md:mt-0 md:pr-9 md:text-statement");
}

/** All of a spark's words that its thing doesn't carry. */
function Words({ post }: { post: Post }) {
  const { kind, aiPrompt, author } = post;
  const title = caption(kind, post.body);
  const text = besideText(kind, post.body);
  return (
    <>
      {aiPrompt && <IdeaLine prompt={aiPrompt} className="mt-2.5 @feed:mt-0.5" />}
      {title && (
        <h2
          className={cn(
            "mt-3 text-balance wrap-anywhere",
            aiPrompt ? "text-[19px]/[1.3] font-semibold text-soft @feed:mt-3.5" : "text-headline @feed:mt-1",
          )}
        >
          {title}
        </h2>
      )}
      {text && (
        <p
          className={cn(
            "wrap-anywhere whitespace-pre-line",
            textStyle(post),
            aiPrompt && "text-soft",
            kind !== "regular" && !aiPrompt && (title ? "@feed:mt-2.5" : "@feed:mt-1"),
          )}
        >
          {text}
        </p>
      )}
      {aiPrompt && <Drafted author={author} className="mt-3 text-link font-normal" />}
    </>
  );
}
