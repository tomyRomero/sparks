import { Marked } from "@/components/search/highlight";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import { LocalTime } from "@/components/ui/local-time";
import type { Post } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { cn } from "@/lib/utils";

type SparkByProps = {
  post: Post;
  /** The face, on a phone and on a computer. */
  size?: readonly [phone: number, computer: number];
  /** What stands at the end of the line: a follow, or the menu of your own. */
  children?: React.ReactNode;
  className?: string;
};

/** Whose spark it is, what kind, and how old. */
export function SparkBy({ post, size = [46, 50], children, className }: SparkByProps) {
  const { author, kind, createdAt, editedAt } = post;
  const wall = `/u/${author.username}`;
  return (
    <header className={cn("flex min-w-0 items-center gap-2.75", className)}>
      <IntentLink href={wall} className="shrink-0 rounded-full" tabIndex={-1} aria-hidden>
        <Avatar name={author.displayName} src={author.avatarUrl} size={size} className="block" />
      </IntentLink>
      <div className="min-w-0 flex-1">
        <IntentLink href={wall} className="block truncate text-name font-bold">
          <Marked text={author.displayName} />
        </IntentLink>
        <p className="truncate text-small/[1.35] text-soft">
          {kindInfo(kind).label}, <LocalTime at={createdAt} format="spoken" />
          {editedAt && ", edited"}
        </p>
      </div>
      {children}
    </header>
  );
}
