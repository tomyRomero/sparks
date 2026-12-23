import { Marked } from "@/components/search/highlight";
import { BoltIcon } from "@/components/ui/icons";
import type { Post, UserSummary } from "@/lib/api/types";
import { besideText, shorten, splitSpark } from "@/lib/spark-text";
import { firstName } from "@/lib/text";
import { cn } from "@/lib/utils";
import { SparkLink } from "./spark-link";

/** Whether a spark is only words: a note without a picture has no thing to show. */
export function isPlain({ kind, imageUrl }: Pick<Post, "kind" | "imageUrl">) {
  return kind === "regular" && !imageUrl;
}

/** What the person typed when the AI wrote the rest. */
export function IdeaLine({ prompt, className }: { prompt: string; className?: string }) {
  return (
    <p className={cn("text-idea text-pretty wrap-anywhere", className)}>{prompt[0].toUpperCase() + prompt.slice(1)}</p>
  );
}

/** The words that stand beside a thing, cut to what a feed has room for. */
export function FeedWords({ post, className }: { post: Post; className?: string }) {
  const text = besideText(post.kind, post.body);
  const { title } = splitSpark(post.kind, post.body);
  // A film and a book carry their titles; the rest say it here.
  const named = title !== null && post.kind !== "movieScript" && post.kind !== "bookPlot";
  if (!text && !named) return null;
  const cut = shorten(text);
  return (
    <p className={cn("text-pretty wrap-anywhere whitespace-pre-line", className)}>
      {named && (
        <>
          <b className="font-bold text-ink">
            <Marked text={/[.!?]$/.test(title) ? title : `${title}.`} />
          </b>{" "}
        </>
      )}
      <Marked text={cut ?? text} />
      {cut !== null && (
        <>
          {" "}
          <SparkLink post={post} className="font-bold text-ink">
            more
          </SparkLink>
        </>
      )}
    </p>
  );
}

export function Drafted({ author, className }: { author: UserSummary; className?: string }) {
  const name = firstName(author.displayName);
  return (
    <p className={cn("flex gap-1.5 text-small/[1.42] text-soft", className)}>
      <BoltIcon className="mt-0.75 size-3.75 text-blue" />
      Drafted with AI from {name}&rsquo;s idea
    </p>
  );
}
