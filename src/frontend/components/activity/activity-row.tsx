import { Fragment } from "react";
import { bubbleStyle } from "@/components/comments/bubble";
import { SparkObject } from "@/components/objects/spark-object";
import { IntentLink } from "@/components/ui/intent-link";
import { LocalTime } from "@/components/ui/local-time";
import { activityDeed, activityHref, inSentence, namedActors, othersPhrase } from "@/lib/activity";
import type { ActivityItem } from "@/lib/api/types";
import { excerpt } from "@/lib/text";
import { cn } from "@/lib/utils";
import { ActivityFaces } from "./activity-faces";

/** Where the row's parts stand; its skeleton uses the same. */
export const activityRowStyle =
  "relative grid grid-cols-[46px_minmax(0,1fr)_auto] gap-x-2.75 py-3.25 wide:grid-cols-[50px_minmax(0,1fr)_auto] wide:grid-rows-[auto_1fr] wide:gap-x-3.5 wide:py-3.5";
const unreadDotStyle =
  "before:absolute before:top-8 before:-left-3 before:size-2 before:rounded-full before:bg-blue wide:before:top-8.75 wide:before:-left-4.5";

/** What someone said is cut to about two lines; the start of the reader's own words can be longer. */
const SAID_MAX = 64;
const OWN_MAX = 120;

/** Who did what to which spark, and the words when there are some. The whole row leads there. */
export function ActivityRow({ item, viewerUsername }: { item: ActivityItem; viewerUsername: string }) {
  const { kind, at, actors, post, unread } = item;
  const said = kind === "comment" || kind === "reply" ? item.excerpt : null;
  const own = kind === "commentLike" ? item.excerpt : null;
  return (
    <IntentLink
      href={activityHref(item, viewerUsername)}
      className={cn(activityRowStyle, "rounded-word", unread && unreadDotStyle)}
    >
      <ActivityFaces kind={kind} actors={actors} />
      <span>
        <span className="block text-body/[1.35] text-pretty wrap-anywhere">
          {unread && <span className="sr-only">New: </span>}
          <Names item={item} /> {activityDeed(item)}
        </span>
        <LocalTime at={at} format="spoken" className="mt-px block text-small/[1.35] text-soft first-letter:uppercase" />
        {own && (
          <span className="mt-0.75 block text-label text-pretty wrap-anywhere text-soft">{excerpt(own, OWN_MAX)}</span>
        )}
      </span>
      {post && (
        <span aria-hidden className="w-14 wide:row-span-2 wide:w-18">
          <SparkObject spark={post} size="small" />
        </span>
      )}
      {said && (
        <span
          data-snug
          className={cn(
            bubbleStyle,
            "col-start-2 -col-end-1 mt-2 max-w-150 self-start rounded-bl-tail bg-say wide:col-end-3",
          )}
        >
          <span className="line-clamp-2 text-pretty">{excerpt(said, SAID_MAX)}</span>
        </span>
      )}
    </IntentLink>
  );
}

/** "Nova, Kai and 10 others", with the names in bold. */
function Names({ item }: { item: ActivityItem }) {
  const { named, others } = namedActors(item.actors, item.count);
  const parts = named.map((actor) => (
    <span key={actor.id} className="font-bold">
      {actor.displayName}
    </span>
  ));
  if (others > 0) parts.push(<span key="others">{othersPhrase(others)}</span>);
  return inSentence(parts).map(({ item: part, before }) => (
    <Fragment key={part.key}>
      {before}
      {part}
    </Fragment>
  ));
}
