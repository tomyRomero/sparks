"use client";

import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/api/types";
import { useFollow } from "@/lib/queries/follows";
import { cn } from "@/lib/utils";

type FollowProps = {
  member: Pick<Member, "username" | "displayName" | "followedByMe">;
  signedIn?: boolean;
};

export function FollowWord({ member, signedIn = true }: FollowProps) {
  const following = member.followedByMe;
  const toggleFollow = useFollow(member.username, following, signedIn);
  return (
    <button
      type="button"
      onClick={toggleFollow}
      className={cn("h-touch shrink-0 pl-3.5 text-control", following ? "text-soft" : "text-blue")}
    >
      <FollowLabel following={following} name={member.displayName} />
    </button>
  );
}

export function FollowPill({ member, signedIn = true }: FollowProps) {
  const following = member.followedByMe;
  const toggleFollow = useFollow(member.username, following, signedIn);
  return (
    <Button variant={following ? "secondary" : "primary"} onClick={toggleFollow}>
      <FollowLabel following={following} name={member.displayName} />
    </Button>
  );
}

function FollowLabel({ following, name }: { following: boolean; name: string }) {
  return (
    <span>
      {following ? "Following" : "Follow"} <span className="sr-only">{name}</span>
    </span>
  );
}
