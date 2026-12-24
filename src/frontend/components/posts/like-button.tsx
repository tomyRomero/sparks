"use client";

import { HeartIcon } from "@/components/ui/icons";
import { type LikeTarget, useLike } from "@/lib/queries/likes";
import { cn } from "@/lib/utils";

export const actionStyle =
  "flex h-control min-w-touch items-center justify-center gap-1.75 rounded-full px-2.25 font-semibold tabular-nums";

export const commentActionStyle =
  "-my-2.25 flex h-touch min-w-touch items-center justify-center gap-1 px-2 font-bold tabular-nums hover:text-ink";

type LikeButtonProps = {
  target: LikeTarget;
  liked: boolean;
  count: number;
  small?: boolean;
  /** Only the heart turns red: a red number is too faint on the wall's grey. */
  onWall?: boolean;
};

export function LikeButton({ target, liked, count, small = false, onWall = false }: LikeButtonProps) {
  const { justLiked, toggle } = useLike(target, liked);
  return (
    <button
      type="button"
      data-like
      onClick={toggle}
      aria-pressed={liked}
      className={cn(small ? commentActionStyle : actionStyle, liked && !onWall && "text-like")}
    >
      <HeartIcon
        className={cn(
          small && "size-4 stroke-[2.3]",
          liked && "fill-current text-like",
          liked && justLiked && "animate-beat",
        )}
      />
      {/* A toggle keeps one name ("Like"); aria-pressed says whether it's on. */}
      {small && count === 0 ? (
        "Like"
      ) : (
        <>
          <span className="sr-only">Like, </span>
          {count}
          <span className="sr-only">{count === 1 ? " like" : " likes"}</span>
        </>
      )}
    </button>
  );
}
