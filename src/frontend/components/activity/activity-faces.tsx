import { Avatar } from "@/components/ui/avatar";
import { CommentIcon, HeartIcon, type Icon, PlusIcon, ReplyIcon } from "@/components/ui/icons";
import type { ActivityItem, ActivityKind } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const signs: Record<ActivityKind, Icon> = {
  postLike: HeartIcon,
  commentLike: HeartIcon,
  comment: CommentIcon,
  reply: ReplyIcon,
  follow: PlusIcon,
};

/** Who did it, two of them at most, and a sign for what they did. */
export function ActivityFaces({ kind, actors }: Pick<ActivityItem, "kind" | "actors">) {
  const [first, second] = actors;
  const Sign = signs[kind];
  const sign = (
    <Sign
      className={cn(
        "absolute -bottom-1 size-6.25 rounded-full border-3 border-wall",
        second ? "-right-3.75 wide:-right-4" : "-right-1.25",
        Sign === HeartIcon
          ? "bg-like fill-current stroke-none p-[3px] text-on-blue"
          : "bg-blue stroke-3 p-1 text-on-blue",
      )}
    />
  );
  return (
    <span aria-hidden className="relative size-11.5 wide:size-12.5">
      {second && (
        <Avatar
          name={second.displayName}
          src={second.avatarUrl}
          size={[33, 36]}
          // Its initials would show in part from behind the other.
          className="absolute top-0 right-0 [&_[data-initials]]:invisible"
        />
      )}
      <Avatar
        name={first.displayName}
        src={first.avatarUrl}
        size={second ? [36, 39] : [46, 50]}
        sign={sign}
        className={cn(second && "absolute bottom-0 left-0 shadow-[0_0_0_2.5px_var(--wall)]")}
      />
    </span>
  );
}
