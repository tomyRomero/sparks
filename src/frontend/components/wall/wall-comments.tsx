"use client";

import { useRef, useState } from "react";
import { EditAndDelete, EditComment } from "@/components/comments/delete-comment";
import { useFitBubbles } from "@/components/comments/use-fit-bubbles";
import { SparkObject } from "@/components/objects/spark-object";
import { CommentIcon, HeartIcon } from "@/components/ui/icons";
import { IntentLink } from "@/components/ui/intent-link";
import { ListFooter } from "@/components/ui/list-footer";
import { LocalTime } from "@/components/ui/local-time";
import type { CursorPage, ProfileComment, SharedSpark } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { kindInfo } from "@/lib/kinds";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { splitSpark } from "@/lib/spark-text";
import { firstName } from "@/lib/text";
import { isWritten, places } from "@/lib/unsent-words";
import { CommentsSkeleton } from "./wall-skeletons";
import { wallCommentsStyle } from "./wall-styles";

type WallCommentsProps = {
  initial: CursorPage<ProfileComment>;
  path: string;
  queryKey: readonly unknown[];
  empty: React.ReactNode;
};

export function WallComments({ initial, path, queryKey, empty }: WallCommentsProps) {
  const { query, items } = usePagedList(path, queryKey, initial);
  if (items.length === 0) return empty;
  return (
    <>
      <ul className={wallCommentsStyle}>
        {items.map((comment) => (
          <li key={comment.id} className="min-w-0">
            <SaidOn comment={comment} />
          </li>
        ))}
      </ul>
      <div className="pt-7.5 md:px-12">
        <ListFooter query={query} loadingLabel="Loading more comments" loading={<CommentsSkeleton count={2} />} />
      </div>
    </>
  );
}

function SaidOn({ comment }: { comment: ProfileComment }) {
  const { post, likeCount, replyCount } = comment;
  const viewer = useViewer();
  const [editing, setEditing] = useState(() => isWritten(places.commentEdit(comment)));
  const row = useRef<HTMLDivElement>(null);
  useFitBubbles(row, `${editing} ${comment.body}`);
  return (
    <div ref={row} className="grid grid-cols-[var(--mini)_minmax(0,1fr)] gap-x-3">
      <IntentLink
        href={`/p/${post.id}`}
        className="col-span-full grid grid-cols-subgrid items-center rounded-[calc(10%+6px)] text-label/[1.35] text-soft"
      >
        <SparkObject spark={post} size="small" />
        <span className="wrap-anywhere">
          {comment.parentCommentId === null ? "On" : "Answered a comment on"}{" "}
          <b className="font-bold text-ink">{nameOf(post, viewer?.id)}</b>
        </span>
      </IntentLink>
      {editing ? (
        <EditComment comment={comment} onClose={() => setEditing(false)} className="col-start-2 mt-2" />
      ) : (
        <IntentLink
          href={`/c/${comment.id}`}
          data-fit
          className="col-start-2 mt-2 block w-fit rounded-bubble rounded-tl-tail bg-say px-3.75 pt-2.25 pb-2.5 text-lead/[1.36] wrap-anywhere whitespace-pre-line"
        >
          {comment.body}
        </IntentLink>
      )}
      <div className="col-start-2 flex items-center gap-3.5 px-3.75 pt-1.25 text-tiny font-semibold text-soft">
        <LocalTime at={comment.createdAt} format="spoken" className="font-normal first-letter:uppercase" />
        {likeCount > 0 && (
          <span className={tallyStyle}>
            <HeartIcon /> {likeCount} <span className="sr-only">{likeCount === 1 ? "like" : "likes"}</span>
          </span>
        )}
        {replyCount > 0 && (
          <span className={tallyStyle}>
            <CommentIcon /> {replyCount} <span className="sr-only">{replyCount === 1 ? "reply" : "replies"}</span>
          </span>
        )}
        {viewer?.id === comment.author.id && !editing && (
          <div className="-ml-2 flex">
            <EditAndDelete comment={comment} onEdit={() => setEditing(true)} />
          </div>
        )}
      </div>
    </div>
  );
}

const tallyStyle = "flex items-center gap-1 [&_svg]:size-4 [&_svg]:stroke-[2.3]";

/** Its title, or "Isla's note", "your note". */
function nameOf({ kind, body, author }: SharedSpark, viewerId: number | undefined): string {
  const whose = author.id === viewerId ? "your" : `${firstName(author.displayName)}’s`;
  return splitSpark(kind, body).title ?? `${whose} ${kindInfo(kind).label.toLowerCase()}`;
}
