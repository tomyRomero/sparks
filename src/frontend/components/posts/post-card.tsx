import { Marked } from "@/components/search/highlight";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import { LocalTime } from "@/components/ui/local-time";
import type { Post } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { AiChip, AiPrompt, KindChip } from "./kind-label";
import { PostActions } from "./post-actions";
import { SparkContent } from "./spark-content";

type PostCardProps = {
  post: Post;
  signedIn: boolean;
  /** Load the picture straight away: it's likely the largest thing on screen. */
  eagerImage?: boolean;
};

export function PostCard({ post, signedIn, eagerImage = false }: PostCardProps) {
  const href = `/p/${post.id}`;
  const profile = `/u/${post.author.username}`;
  const lastComment = post.lastComments.at(-1);
  return (
    <article
      aria-label={`${kindInfo(post.kind).label} by ${post.author.displayName}`}
      className="@container flex flex-col gap-3.5 rounded-[18px] border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      <header className="flex items-center gap-3">
        <IntentLink href={profile} className="shrink-0 rounded-full" tabIndex={-1} aria-hidden>
          <Avatar name={post.author.displayName} src={post.author.avatarUrl} size={44} />
        </IntentLink>
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
          <IntentLink href={profile} className="truncate text-[15.5px] font-semibold hover:underline">
            <Marked text={post.author.displayName} />
          </IntentLink>
          <span className="truncate font-mono text-xs text-muted">
            @<Marked text={post.author.username} /> ·{" "}
            <IntentLink href={href} className="hover:underline">
              <LocalTime at={post.createdAt} />
            </IntentLink>
          </span>
        </div>
        {post.aiPrompt && <AiChip />}
        <KindChip kind={post.kind} />
      </header>

      <SparkContent post={post} variant="card" eagerImage={eagerImage} />

      {lastComment && (
        // The commenter's face and name go to their profile; anywhere else
        // opens the spark's comments.
        <div className="relative flex items-start gap-2.5 rounded-xl bg-raised px-3.5 py-3 transition-colors has-[a:hover]:bg-line/60">
          <IntentLink
            href={`/u/${lastComment.author.username}`}
            className="relative z-10 shrink-0 rounded-full"
            tabIndex={-1}
            aria-hidden
          >
            <Avatar name={lastComment.author.displayName} src={lastComment.author.avatarUrl} size={28} />
          </IntentLink>
          <p className="line-clamp-2 min-w-0 text-sm leading-normal">
            <IntentLink
              href={`/u/${lastComment.author.username}`}
              className="relative z-10 font-semibold hover:underline"
            >
              {lastComment.author.displayName}
            </IntentLink>{" "}
            <IntentLink
              href={`${href}#comments`}
              className="text-ink-soft after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand/50"
            >
              {lastComment.body}
            </IntentLink>
          </p>
        </div>
      )}

      {post.aiPrompt && <AiPrompt prompt={post.aiPrompt} />}

      <PostActions post={post} signedIn={signedIn} commentsHref={`${href}#comments`} />
    </article>
  );
}
