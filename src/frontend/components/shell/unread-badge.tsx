import { cn } from "@/lib/utils";

type UnreadBadgeProps = {
  count: number | undefined;
  /** Adds " unread" for screen readers, where the badge is part of a link's name. */
  spoken?: boolean;
  className?: string;
};

export function UnreadBadge({ count, spoken = false, className }: UnreadBadgeProps) {
  if (!count) return null;
  return (
    <span
      className={cn(
        "h-4.75 min-w-4.75 rounded-full bg-blue px-1.25 text-center text-badge text-on-blue tabular-nums",
        className,
      )}
    >
      {shown(count)}
      {spoken && <span className="sr-only"> unread</span>}
    </span>
  );
}

/** A link's name with its badge, worded so it contains what the badge shows. */
export function unreadLabel(label: string, count: number | undefined) {
  return count ? `${label}, ${shown(count)} unread` : label;
}

function shown(count: number) {
  return count > 99 ? "99+" : String(count);
}
