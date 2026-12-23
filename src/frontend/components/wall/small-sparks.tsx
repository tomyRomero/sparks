"use client";

import { SparkObject } from "@/components/objects/spark-object";
import { SparkLink } from "@/components/posts/spark-link";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import { ListFooter } from "@/components/ui/list-footer";
import type { CursorPage, Post } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { splitSpark } from "@/lib/spark-text";
import { CloseSkeleton } from "./wall-skeletons";
import { closeStyle } from "./wall-styles";

type SmallSparksProps = {
  initial: CursorPage<Post>;
  path: string;
  queryKey: readonly unknown[];
  empty: React.ReactNode;
  /** What stands under each: whose it is, or what was made of it. */
  under: "maker" | "answer";
};

/** Many sparks at once, hung small: a member's pictures, or what they like. */
export function SmallSparks({ initial, path, queryKey, empty, under }: SmallSparksProps) {
  const { query, items } = usePagedList(path, queryKey, initial);
  if (items.length === 0) return empty;
  const Under = under === "maker" ? Maker : Answer;
  return (
    <>
      <ul className={closeStyle}>
        {items.map((post, index) => (
          <li key={post.id} className="min-w-0">
            <SmallSpark post={post} eager={index < 4}>
              <Under post={post} />
            </SmallSpark>
          </li>
        ))}
      </ul>
      <div className="pt-9 md:px-12">
        <ListFooter
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          failed={query.isFetchNextPageError}
          fetchNextPage={query.fetchNextPage}
          loadingLabel="Loading more sparks"
          loading={<CloseSkeleton />}
        />
      </div>
    </>
  );
}

function SmallSpark({ post, eager, children }: { post: Post; eager: boolean; children: React.ReactNode }) {
  const { label } = kindInfo(post.kind);
  const maker = post.author.displayName;
  return (
    <article aria-label={`${label} by ${maker}`}>
      <SparkLink post={post} data-thing={post.id} className="block rounded-[3px]">
        <SparkObject spark={asPrint(post)} size="close" eager={eager} />
        <span className="sr-only">{`Open the ${label.toLowerCase()} by ${maker}`}</span>
      </SparkLink>
      {children}
    </article>
  );
}

/** This small, a note with a picture is its picture. */
function asPrint(post: Post): Post {
  return post.kind === "regular" && post.imageUrl ? { ...post, kind: "photography" } : post;
}

function Answer({ post: { kind, body, likeCount, commentCount } }: { post: Post }) {
  const likes = `${likeCount} ${likeCount === 1 ? "like" : "likes"}`;
  const comments = `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`;
  return (
    <p className="mt-3 text-[15.5px]/[1.3]">
      <b className="block truncate font-bold">{splitSpark(kind, body).title ?? kindInfo(kind).label}</b>
      <span className="mt-px block text-[14.5px] text-soft">{commentCount ? `${likes}, ${comments}` : likes}</span>
    </p>
  );
}

function Maker({ post: { kind, author } }: { post: Post }) {
  return (
    <IntentLink href={`/u/${author.username}`} className="mt-2.5 flex min-h-touch items-center gap-2">
      <Avatar name={author.displayName} src={author.avatarUrl} size={32} />
      <span className="min-w-0 text-[15.5px]/[1.25]">
        <b className="block truncate font-bold">{author.displayName}</b>
        <span className="block text-fine/[1.25] text-soft">{kindInfo(kind).label}</span>
      </span>
    </IntentLink>
  );
}
