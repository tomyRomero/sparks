"use client";

import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/api/types";
import { useFollow } from "@/lib/queries/follows";
import { cn } from "@/lib/utils";

type FollowProps = {
  member: Pick<Member, "username" | "displayName" | "followedByMe">;
  /** A guest is sent to sign in and back. */
  signedIn?: boolean;
};

/** A follow as one word, for a byline or a row of people: blue while it's there to press. */
export function FollowWord({ member, signedIn = true }: FollowProps) {
  const { following, toggle } = useFollow(member.username, member.followedByMe, signedIn);
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn("h-touch shrink-0 pl-3.5 text-control", following ? "text-soft" : "text-blue")}
    >
      <FollowLabel following={following} name={member.displayName} />
    </button>
  );
}

/** The same as a button, on their own wall. */
export function FollowPill({ member, signedIn = true }: FollowProps) {
  const { following, toggle } = useFollow(member.username, member.followedByMe, signedIn);
  return (
    <Button variant={following ? "secondary" : "primary"} onClick={toggle}>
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
