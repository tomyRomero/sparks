"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { type LikeControl, type LikeTarget, useLike } from "@/lib/queries/likes";
import { cn } from "@/lib/utils";

type LikeButtonProps = {
  target: LikeTarget;
  liked: boolean;
  count: number;
  signedIn: boolean;
  size?: "md" | "sm";
};

export function LikeButton({ target, liked, count, signedIn, size }: LikeButtonProps) {
  const like = useLike(target, { liked, likeCount: count }, signedIn);
  return <LikeToggle like={like} size={size} />;
}

export function LikeToggle({ like, size = "md" }: { like: LikeControl; size?: "md" | "sm" }) {
  const { state, burst, toggle } = like;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={state.liked}
      className={cn(
        "group inline-flex items-center font-mono text-muted transition-colors hover:bg-like/10 hover:text-like",
        size === "sm"
          ? "gap-1.5 rounded-md px-2 py-1 text-[11px]"
          : "h-[34px] gap-[7px] rounded-[9px] px-2.5 text-[12.5px]",
        state.liked && "text-like",
      )}
    >
      <span className="relative inline-flex">
        <Heart
          // A new element per like, so the pop plays every time.
          key={`heart-${burst}`}
          className={cn(
            size === "sm" ? "size-3.5" : "size-[18px]",
            "transition-transform duration-150 group-active:scale-[0.82]",
            state.liked && "fill-current",
            state.liked && burst > 0 && "animate-heart-pop",
          )}
          aria-hidden
        />
        {state.liked && burst > 0 && <LikeBurst key={`burst-${burst}`} />}
      </span>
      {/* A toggle keeps one name ("Like"); aria-pressed says whether it's on. */}
      <span className="sr-only">Like, </span>
      <RollingCount value={state.likeCount} />
      <span className="sr-only">{state.likeCount === 1 ? " like" : " likes"}</span>
    </button>
  );
}

const SPARKS = 8;

/** A ring and a few sparks thrown off the heart. */
function LikeBurst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      <span className="animate-like-ring absolute -inset-1.5 rounded-full border-2 border-like" />
      {Array.from({ length: SPARKS }, (_, index) => (
        <span
          key={index}
          className={cn(
            "animate-like-spark absolute top-1/2 left-1/2 size-[3px] rounded-full",
            index % 2 ? "bg-charge-bright" : "bg-like",
          )}
          style={{ "--angle": `${(360 / SPARKS) * index}deg` } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

/** The new number rolls in from below when it goes up, from above when it goes down. */
function RollingCount({ value }: { value: number }) {
  const [shown, setShown] = useState({ value, roll: "" });
  if (shown.value !== value) {
    setShown({ value, roll: value > shown.value ? "animate-roll-up" : "animate-roll-down" });
  }

  return (
    <span className="inline-flex overflow-hidden tabular-nums">
      <span key={value} className={cn("inline-block", shown.roll)}>
        {value}
      </span>
    </span>
  );
}
