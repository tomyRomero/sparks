"use client";

import { useState } from "react";
import { SparkObject } from "@/components/objects/spark-object";
import type { Post } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { splitSpark } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { SparkLink } from "./spark-link";

type SparkThingProps = {
  post: Post;
  /** Load the picture straight away: it's likely the largest thing on screen. */
  eager?: boolean;
  className?: string;
};

/** The spark itself, on its ground, and the way to open it. A joke turns over first. */
export function SparkThing({ post, eager, className }: SparkThingProps) {
  const [turned, setTurned] = useState(false);
  const { punchline } = splitSpark(post.kind, post.body);
  const label = kindInfo(post.kind).label.toLowerCase();
  return (
    <>
      <SparkLink
        post={post}
        data-thing={post.id}
        className={cn("block rounded-ground", className)}
        onClick={(event) => {
          if (!punchline || turned) return;
          event.preventDefault();
          setTurned(true);
        }}
      >
        <SparkObject
          spark={post}
          size="feed"
          turned={turned}
          eager={eager}
          className="@feed:min-h-100 @feed:rounded-r-none!"
        />
        <span className="sr-only">{punchline && !turned ? "" : `Open the ${label} by ${post.author.displayName}`}</span>
      </SparkLink>
      {punchline && (
        <span role="status" className="sr-only">
          {turned && punchline}
        </span>
      )}
    </>
  );
}
