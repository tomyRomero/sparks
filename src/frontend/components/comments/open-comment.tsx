"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { SparkLine } from "@/components/posts/spark-line";
import { SparkLink } from "@/components/posts/spark-link";
import { Byline } from "@/components/profile/byline";
import { EditForm } from "@/components/ui/edit-form";
import { LocalTime } from "@/components/ui/local-time";
import { api } from "@/lib/api/client";
import type { Comment, CursorPage, Post } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { limits } from "@/lib/limits";
import { queryKeys } from "@/lib/queries/keys";
import { addReply, editComment } from "@/lib/queries/talk";
import { useWatchPost } from "@/lib/realtime/post";
import { firstName } from "@/lib/text";
import { isWritten, places } from "@/lib/unsent-words";
import { cn } from "@/lib/utils";
import { CommentActions } from "./comment-actions";
import { CommentList } from "./comment-list";
import { DeleteComment } from "./delete-comment";
import { ReplyField } from "./reply-field";
import { SignInToTalk } from "./sign-in-to-talk";
import { UpperComment } from "./upper-comment";

type OpenCommentProps = {
  initial: Comment;
  /** The spark it's under. */
  on: Post;
  /** The comment it answers, if it answers one. */
  parent: Comment | null;
  replies: CursorPage<Comment>;
};

/** One comment, set the way a plain note is, between what it's about and what was answered. */
export function OpenComment({ initial, on, parent, replies }: OpenCommentProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const viewer = useViewer();
  const { data: comment } = useQuery({
    queryKey: queryKeys.comment(initial.id),
    queryFn: () => api<Comment>(`/comments/${initial.id}`),
    initialData: initial,
  });
  // Kept in the cache too: that's what tells a live change that there's something new to fetch.
  const { data: post } = useQuery({
    queryKey: queryKeys.post(on.id),
    queryFn: () => api<Post>(`/posts/${on.id}`),
    initialData: on,
  });
  useWatchPost(on.id);
  const [editing, setEditing] = useState(() => isWritten(places.commentEdit(initial)));
  const [deleting, setDeleting] = useState(false);
  const talk = useRef<HTMLElement>(null);
  const { id, author, body, createdAt, editedAt, postId } = comment;

  function goToTalk() {
    const field = talk.current?.querySelector<HTMLElement>("[data-foot-line] input");
    if (field) field.focus();
    else talk.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className="group/page flex min-h-[calc(100dvh-var(--spacing-head)-var(--spacing-bar))] flex-col wide:min-h-0">
      <SparkLink post={post} className="block px-gutter pt-1.5 pb-4.5 md:px-0 wide:self-start wide:pt-0 wide:pb-5.5">
        <SparkLine spark={post} />
      </SparkLink>
      {parent && <UpperComment comment={parent} />}
      <div className="flex flex-1 flex-col wide:grid wide:grid-cols-[minmax(0,1fr)_minmax(300px,var(--spacing-side))] wide:items-start">
        <article aria-label={`Comment by ${author.displayName}`} className="px-gutter md:px-0">
          <Byline
            author={author}
            line={
              <>
                <LocalTime at={createdAt} format="spoken" />
                {editedAt && ", edited"}
              </>
            }
          />
          {editing ? (
            <EditForm
              place={places.commentEdit(comment)}
              label="Edit your comment"
              words={body}
              maxLength={limits.commentBodyMax}
              onSave={(words) => editComment(queryClient, id, words)}
              onClose={() => setEditing(false)}
              className="mt-3 mb-5 wide:mr-9"
            />
          ) : (
            <p className="mt-2.5 text-note text-pretty wrap-anywhere whitespace-pre-line wide:pr-9">{body}</p>
          )}
          <CommentActions
            comment={comment}
            onReply={goToTalk}
            onEdit={() => setEditing(true)}
            onDelete={() => setDeleting(true)}
          />
        </article>
        <section
          ref={talk}
          aria-label="Replies"
          className={cn(
            "group/talk mt-3.5 flex flex-1 scroll-mt-20 flex-col gap-3.5 px-gutter outline-none md:px-0 [&>ul]:gap-2",
            "wide:mt-0 wide:rounded-ground wide:bg-room wide:px-4 wide:pt-4.5 wide:pb-4 wide:[--say:var(--said)] wide:[--talk-face:2.375rem]",
          )}
        >
          <CommentList
            path={`/comments/${id}/replies`}
            queryKey={queryKeys.replies(id)}
            initial={replies}
            authorId={post.author.id}
            empty={!viewer && <p className="text-link text-soft">No replies yet</p>}
          />
          {viewer ? (
            // Above the bottom bar on a phone, whose room the page leaves below it.
            <div
              data-foot-line
              // One line to write in at a time.
              className="fade-above sticky bottom-bar z-10 -mx-gutter mt-auto -mb-4 bg-wall px-gutter py-2.25 shadow-[0_-1px_0_var(--line)] group-has-[[data-closes]]/talk:hidden max-wide:group-has-[[data-closes]]/page:hidden md:mx-0 md:px-0 wide:static wide:mb-0 wide:bg-transparent wide:p-0 wide:shadow-none wide:before:hidden"
            >
              <ReplyField
                place={places.reply(comment)}
                label={`Reply to ${author.displayName}`}
                placeholder={`Reply to ${firstName(author.displayName)}`}
                onSend={(words) => addReply(queryClient, comment, words)}
              />
            </div>
          ) : (
            <SignInToTalk>Sign in to reply</SignInToTalk>
          )}
        </section>
      </div>
      <DeleteComment
        comment={comment}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => router.replace(parent ? `/c/${parent.id}` : `/p/${postId}`)}
      />
    </div>
  );
}
