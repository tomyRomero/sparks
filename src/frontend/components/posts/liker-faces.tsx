"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import type { Post, UserSummary } from "@/lib/api/types";
import { firstName } from "@/lib/text";
import { cn } from "@/lib/utils";
import { SparkLink } from "./spark-link";

const FACES = 5;
// Each circle but the last is partly covered by the next, and its initials stand in the middle of what shows. The
// circles move closer below 372px and shrink below 350px, to leave room for the buttons beside them.
const faceStyle =
  "shrink-0 rounded-full border-3 border-wall first:-ml-0.75 not-first:-ml-3.5 not-first:max-[23.25rem]:ml-[calc(12.5vw-4rem)] max-[21.875rem]:my-1.5 max-[21.875rem]:size-8 first:max-[21.875rem]:-ml-1.75 not-first:max-[21.875rem]:-ml-2.75 not-last:[&_[data-initials]]:-translate-x-1.25 not-last:max-[23.25rem]:[&_[data-initials]]:translate-x-[calc(6.25vw-1.875rem)] not-last:max-[21.875rem]:[&_[data-initials]]:-translate-x-1";
const smallFaceStyle =
  "shrink-0 rounded-full border-[2.5px] border-wall first:-ml-0.5 not-first:-ml-2.75 not-last:[&_[data-initials]]:-translate-x-1";

type LikerFacesProps = {
  post: Post;
  /** Pressing them opens the spark. */
  opens: boolean;
  /** In the line under an object, rather than on its edge. */
  small?: boolean;
  className?: string;
};

/** A new like is a face that flies there from the heart. */
export function LikerFaces({ post, opens, small = false, className }: LikerFacesProps) {
  const { likers, likeCount } = post;
  const row = useRef<HTMLSpanElement>(null);
  const newcomer = useNewcomer(likers);
  // Measured before the face first shows, since the heart can be anywhere in the row.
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

/** Whoever liked it since the page opened. */
function useNewcomer(likers: UserSummary[]): number | null {
  const ids = likers.map(({ id }) => id);
  const [last, setLast] = useState<{ ids: number[]; newcomer: number | null }>({ ids, newcomer: null });
  if (ids.join() !== last.ids.join()) {
    const joined = ids.length > 0 && !last.ids.includes(ids[0]);
    setLast({ ids, newcomer: joined ? ids[0] : null });
  }
  return last.newcomer;
}
