import { Marked } from "@/components/search/highlight";
import { Avatar } from "@/components/ui/avatar";
import { IntentLink } from "@/components/ui/intent-link";
import type { Member } from "@/lib/api/types";
import { cn } from "@/lib/utils";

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

const lineStyle = "line-clamp-2 text-small/[1.35] text-soft";

type PersonRowProps = {
  person: Member;
  /** Keeps the username beside a bio, since it may be what matched. */
  inSearch?: boolean;
  children?: React.ReactNode;
};

export function PersonRow({ person, inSearch = false, children }: PersonRowProps) {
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
        {(inSearch || !person.bio) && (
          <p className={lineStyle}>
            @<Marked text={person.username} />
          </p>
        )}
        {person.bio && <p className={lineStyle}>{person.bio}</p>}
      </div>
      {children && <div className="relative">{children}</div>}
    </li>
  );
}
