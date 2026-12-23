"use client";

import { Check, UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { type FollowControl, useFollow } from "@/lib/queries/follows";
import { cn } from "@/lib/utils";

type FollowButtonProps = {
  username: string;
  following: boolean;
  signedIn: boolean;
  className?: string;
};

export function FollowButton({ username, following, signedIn, className }: FollowButtonProps) {
  const follow = useFollow(username, following, signedIn);
  return <FollowToggle follow={follow} username={username} className={className} />;
}

/**
 * Follow, or Following once followed. Pointing at or tabbing to Following
 * says Unfollow, so the label names what a press will do; right after a
 * follow it waits for the pointer to leave, so the click that followed
 * doesn't land on a red Unfollow.
 */
export function FollowToggle({
  follow,
  username,
  className,
}: {
  follow: FollowControl;
  username: string;
  className?: string;
}) {
  const { following, toggle } = follow;
  const [justFollowed, setJustFollowed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  function press() {
    setJustFollowed(!following);
    setAnnouncement(following ? `Unfollowed @${username}` : `Following @${username}`);
    toggle();
  }

  const handle = <span className="sr-only"> @{username}</span>;
  return (
    <>
      {following ? (
        <Button
          variant="secondary"
          size="sm"
          onClick={press}
          onPointerLeave={() => setJustFollowed(false)}
          className={cn(
            "group min-w-[7.5rem]",
            !justFollowed && "hover:border-danger/40 hover:bg-danger/8 hover:text-danger",
            "focus-visible:border-danger/40 focus-visible:bg-danger/8 focus-visible:text-danger",
            className,
          )}
        >
          <span className={cn("contents group-focus-visible:hidden", !justFollowed && "group-hover:hidden")}>
            <Check aria-hidden />
            Following
          </span>
          <span className={cn("hidden group-focus-visible:contents", !justFollowed && "group-hover:contents")}>
            Unfollow
            {handle}
          </span>
        </Button>
      ) : (
        <Button size="sm" onClick={press} className={cn("min-w-[7.5rem]", className)}>
          <UserPlus aria-hidden />
          Follow
          {handle}
        </Button>
      )}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
