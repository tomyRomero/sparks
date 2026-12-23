import { Marked } from "@/components/search/highlight";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import type { UserSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** People on a page, with more room to a row than in a window. */
export function PersonRows({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "grid grid-cols-1 *:min-h-18 *:py-3 wide:auto-rows-fr wide:*:items-start wide:*:py-3.25",
        className,
      )}
      {...props}
    />
  );
}

type PersonRowProps = {
  person: UserSummary & { bio?: string | null };
  /** What stands at its end: a follow, usually. */
  children?: React.ReactNode;
};

/** Someone in a list of people: the whole row goes to their wall, but for what stands at its end. */
export function PersonRow({ person, children }: PersonRowProps) {
  return (
    <li className="relative flex min-h-15.5 items-center gap-2.75 py-2">
      <Avatar name={person.displayName} src={person.avatarUrl} size={[46, 50]} />
      <div className="min-w-0 flex-1">
        <IntentLink
          href={`/u/${person.username}`}
          className="block truncate text-name font-bold after:absolute after:inset-0 after:rounded-2xl"
        >
          <Marked text={person.displayName} />
        </IntentLink>
        <p className="line-clamp-2 text-small/[1.35] text-soft">
          {person.bio || (
            <>
              @<Marked text={person.username} />
            </>
          )}
        </p>
      </div>
      {children && <div className="relative">{children}</div>}
    </li>
  );
}
