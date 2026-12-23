"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import type { Post, UserSummary } from "@/lib/api/types";
import { firstName } from "@/lib/text";
import { cn } from "@/lib/utils";
import { SparkLink } from "./spark-link";

const FACES = 5;
const faceStyle =
  "shrink-0 rounded-full border-3 border-wall first:-ml-0.75 not-first:-ml-3.5 not-first:max-[22.5rem]:-ml-6";
const smallFaceStyle = "shrink-0 rounded-full border-[2.5px] border-wall first:-ml-0.5 not-first:-ml-2.75";

type LikerFacesProps = {
  post: Post;
  /** A press on them opens the spark. */
  opens: boolean;
  /** In the line under a thing, rather than on its edge. */
  small?: boolean;
  className?: string;
};

/** Who liked a spark, standing on the edge of the thing. A new like is a face that flies there from the heart. */
export function LikerFaces({ post, opens, small = false, className }: LikerFacesProps) {
  const { likers, likeCount } = post;
  const row = useRef<HTMLSpanElement>(null);
  const newcomer = useNewcomer(likers);
  // The heart is wherever the row's buttons ended up, so the way there is measured before the face first shows.
  useLayoutEffect(() => {
    const heart = row.current?.closest("[data-likes]")?.querySelector("[data-like]");
    if (!row.current || !heart || newcomer === null) return;
    const [from, to] = [heart.getBoundingClientRect(), row.current.getBoundingClientRect()];
    row.current.style.setProperty("--from-x", `${from.left - to.left}px`);
    row.current.style.setProperty("--from-y", `${from.top - to.top}px`);
  }, [newcomer]);

  if (likeCount === 0 || likers.length === 0) return null;
  const shown = likers.slice(0, likeCount > FACES ? FACES - 1 : FACES);
  const more = likeCount - shown.length;
  const style = cn("relative z-1 rounded-full", small && "flex h-touch items-center", className);
  const face = small ? smallFaceStyle : faceStyle;
  const faces = (
    <>
      <span ref={row} className="flex">
        {shown.map((liker) => (
          <Avatar
            key={liker.id}
            name={liker.displayName}
            src={liker.avatarUrl}
            size={small ? 34 : [44, 48]}
            className={cn(face, liker.id === newcomer && "animate-land")}
          />
        ))}
        {more > 0 && (
          <span
            aria-hidden
            className={cn(
              face,
              "relative grid place-items-center bg-say font-bold",
              small ? "size-8.5 text-[11px]" : "size-11 text-tiny wide:size-12",
            )}
          >
            +{more}
          </span>
        )}
      </span>
      <span className="sr-only">Liked by {names(shown, likeCount)}</span>
    </>
  );
  return opens ? (
    <SparkLink post={post} className={style}>
      {faces}
    </SparkLink>
  ) : (
    <div className={style}>{faces}</div>
  );
}

/** "Theo", "Theo and Isla", "Theo, Isla and 3 others". */
function names(likers: UserSummary[], count: number) {
  const [first, second] = likers.map(({ displayName }) => firstName(displayName));
  if (count === 1 || !second) return first;
  if (count === 2) return `${first} and ${second}`;
  return `${first}, ${second} and ${count - 2} ${count === 3 ? "other" : "others"}`;
}

/** Whoever has joined the front of the row since the page opened: they liked it just now. */
function useNewcomer(likers: UserSummary[]): number | null {
  const ids = likers.map(({ id }) => id);
  const [last, setLast] = useState<{ ids: number[]; newcomer: number | null }>({ ids, newcomer: null });
  if (ids.join() !== last.ids.join()) {
    const joined = ids.length > 0 && !last.ids.includes(ids[0]);
    setLast({ ids, newcomer: joined ? ids[0] : null });
  }
  return last.newcomer;
}
