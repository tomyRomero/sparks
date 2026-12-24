"use client";

import { useEffect, useRef, useState } from "react";
import { SparkObject } from "@/components/objects/spark-object";
import { TurningJoke } from "@/components/objects/turning-joke";
import { HeartIcon } from "@/components/ui/icons";
import type { Post } from "@/lib/api/types";
import { splitSpark } from "@/lib/spark-text";
import { cn } from "@/lib/utils";
import { PictureViewer } from "./picture-viewer";

type OpenThingProps = {
  post: Post;
  /** A shortcut to the like button. */
  onDoubleTap: () => void;
  className?: string;
};

export function OpenThing({ post, onDoubleTap, className }: OpenThingProps) {
  const [viewing, setViewing] = useState(false);
  const [hearts, setHearts] = useState(0);
  const tap = useTap(
    () => setViewing(true),
    () => {
      setHearts((count) => count + 1);
      onDoubleTap();
    },
  );
  const thing = <SparkObject spark={post} size="open" eager className="size-full" />;
  const style = cn("block w-full overflow-hidden rounded-(--round) text-left", className);

  if (splitSpark(post.kind, post.body).punchline) {
    return <TurningJoke spark={post} size="open" eager data-thing={post.id} className={style} />;
  }
  if (!post.imageUrl) {
    return (
      <div data-thing={post.id} className={style}>
        {thing}
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        data-thing={post.id}
        onClick={tap}
        className={cn("relative cursor-zoom-in touch-manipulation", style)}
      >
        {thing}
        <span className="sr-only">View the whole picture</span>
        {hearts > 0 && (
          <span key={hearts} aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
            <HeartIcon className="size-28 animate-big-heart fill-like text-like drop-shadow-[0_6px_24px_rgb(0_0_0/0.35)] motion-reduce:animate-fade-flash!" />
          </span>
        )}
      </button>
      <PictureViewer src={post.imageUrl} description={post.imageDescription} open={viewing} onOpenChange={setViewing} />
    </>
  );
}

const DOUBLE_TAP_MS = 300;

/** A single tap waits until it can't be the first of two. A key press doesn't. */
function useTap(onTap: () => void, onDoubleTap: () => void) {
  const waiting = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(waiting.current), []);
  return (event: React.MouseEvent) => {
    if (event.detail === 0) return onTap();
    if (waiting.current !== undefined) {
      window.clearTimeout(waiting.current);
      waiting.current = undefined;
      return onDoubleTap();
    }
    waiting.current = window.setTimeout(() => {
      waiting.current = undefined;
      onTap();
    }, DOUBLE_TAP_MS);
  };
}
