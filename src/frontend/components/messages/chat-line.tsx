import { bubbleStyle, talkFace } from "@/components/comments/bubble";
import { SparkObject } from "@/components/objects/spark-object";
import { SparkLink } from "@/components/posts/spark-link";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import type { Message, SharedSpark, UserSummary } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { caption, sparkTitle } from "@/lib/spark-text";
import { cn } from "@/lib/utils";

/** Several messages from one person, one under the other. */
export const chatRunStyle = "mt-4 grid grid-cols-[minmax(0,1fr)] gap-1";

/** Past this a message runs to more lines than get balanced. */
const LONG = 280;

type ChatLineProps = {
  message: Pick<Message, "body" | "sharedPost">;
  /** Whoever wrote it, when that isn't the reader. */
  from?: UserSummary;
  /** The last thing they said in one go: their face stands beside it. */
  last?: boolean;
  /** What stands under it: when it was, or how far along. */
  under?: React.ReactNode;
  title?: string;
};

/** One message: words, a spark, or a spark with words under it. */
export function ChatLine({ message: { body, sharedPost }, from, last = false, under, title }: ChatLineProps) {
  return (
    <li
      title={title}
      className={cn(
        "grid max-w-[84%] gap-x-2 wide:max-w-115",
        from ? "grid-cols-[var(--talk-face)_minmax(0,auto)] justify-start *:col-start-2" : "ml-auto justify-items-end",
      )}
    >
      {from && last && (
        <IntentLink
          href={`/u/${from.username}`}
          tabIndex={-1}
          aria-hidden
          className={cn("col-start-1! self-end rounded-full", sharedPost && body ? "row-start-3" : "row-start-1")}
        >
          <Avatar name={from.displayName} src={from.avatarUrl} size={38} className={cn("block", talkFace)} />
        </IntentLink>
      )}
      {sharedPost && <SharedSparkInChat spark={sharedPost} />}
      {body && (
        <p
          data-snug
          className={cn(
            bubbleStyle,
            "max-w-full whitespace-pre-line",
            // Browsers only balance a few lines; a long message can still be kept from ending on one word.
            body.length > LONG ? "text-pretty" : "text-balance",
            sharedPost && "mt-1",
            from ? "rounded-bl-tail bg-say" : "rounded-br-tail bg-blue text-on-blue",
          )}
        >
          {body}
        </p>
      )}
      {!body && !sharedPost && (
        <p className={cn(bubbleStyle, "bg-say text-soft", from ? "rounded-bl-tail" : "rounded-br-tail")}>
          This spark was deleted.
        </p>
      )}
      {under && (
        <div className={cn("text-tiny text-soft", body || !sharedPost ? "px-3.75 pt-0.75" : "w-59 wide:w-70")}>
          {under}
        </div>
      )}
    </li>
  );
}

/** A spark someone sent, as the thing it is. A joke keeps its punchline to itself. */
function SharedSparkInChat({ spark }: { spark: SharedSpark }) {
  const title = caption(spark.kind, spark.body);
  const { label } = kindInfo(spark.kind);
  return (
    <SparkLink post={spark} className="row-span-2 grid w-59 max-w-full grid-rows-subgrid rounded-bubble wide:w-70">
      <div aria-hidden data-thing={spark.id}>
        <SparkObject spark={spark} size="small" sizes="280px" className="rounded-bubble!" />
      </div>
      <span className="pt-1.5 text-fine/[1.35] wrap-anywhere text-soft">
        {title ? (
          <>
            <b className="font-bold text-ink">{title}</b>, {label.toLowerCase()}
          </>
        ) : (
          <>
            <span className="sr-only">{sparkTitle(spark.kind, spark.body)}. </span>
            {label}
          </>
        )}{" "}
        by {spark.author.displayName}
      </span>
    </SparkLink>
  );
}
