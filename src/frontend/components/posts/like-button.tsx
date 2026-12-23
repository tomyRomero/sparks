"use client";

import { HeartIcon } from "@/components/ui/icons";
import { type LikeControl, type LikeTarget, useLike } from "@/lib/queries/likes";
import { cn } from "@/lib/utils";

/** What a like, a comment count and a share have in common under a spark. */
export const actionStyle =
  "flex h-control min-w-touch items-center justify-center gap-1.75 rounded-full px-2.25 font-semibold tabular-nums";

/** The same under a comment: small words in a low line, each still as big as a finger. */
export const deedStyle =
  "-my-2.25 flex h-touch min-w-touch items-center justify-center gap-1 px-2 font-bold tabular-nums hover:text-ink";

type LikeButtonProps = {
  target: LikeTarget;
  liked: boolean;
  count: number;
  /** A line of small words under a comment, rather than the row under a spark. */
  small?: boolean;
};

export function LikeButton({ target, liked, count, small }: LikeButtonProps) {
  return <LikeToggle like={useLike(target, { liked, likeCount: count })} small={small} />;
}

type LikeToggleProps = {
  like: LikeControl;
  small?: boolean;
  /** On a wall only the heart turns red: a red number is too faint on its grey. */
  onWall?: boolean;
};

export function LikeToggle({ like, small = false, onWall = false }: LikeToggleProps) {
  const { liked, likeCount } = like.state;
  return (
    <button
      type="button"
      data-like
      onClick={like.toggle}
      aria-pressed={liked}
      className={cn(small ? deedStyle : actionStyle, liked && !onWall && "text-like")}
    >
      <HeartIcon
        className={cn(
          small && "size-4 stroke-[2.3]",
          liked && "fill-current text-like",
          liked && like.justLiked && "animate-beat",
        )}
      />
      {/* A toggle keeps one name ("Like"); aria-pressed says whether it's on. */}
      {small && likeCount === 0 ? (
        "Like"
      ) : (
        <>
          <span className="sr-only">Like, </span>
          {likeCount}
          <span className="sr-only">{likeCount === 1 ? " like" : " likes"}</span>
        </>
      )}
    </button>
  );
}
