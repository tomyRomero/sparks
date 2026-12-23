import { Marked } from "@/components/search/highlight";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import type { UserSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type BylineProps = {
  author: UserSummary;
  /** The face, on a phone and on a computer. */
  size?: readonly [phone: number, computer: number];
  /** Under the name: what it is, how old. */
  line: React.ReactNode;
  /** What stands at the end of the line: a follow, or the menu of your own. */
  children?: React.ReactNode;
  className?: string;
};

/** Whose words these are. The face and the name both lead to their wall. */
export function Byline({ author, size = [46, 50], line, children, className }: BylineProps) {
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
        <p className="truncate text-small/[1.35] text-soft">{line}</p>
      </div>
      {children}
    </header>
  );
}
