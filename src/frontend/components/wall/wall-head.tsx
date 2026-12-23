"use client";

import Link from "next/link";
import { FollowPill } from "@/components/posts/follow";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LocalTime } from "@/components/ui/local-time";
import type { Presence, Profile } from "@/lib/api/types";
import { useProfile } from "@/lib/queries/follows";
import { usePresence } from "@/lib/queries/presence";
import { shortCount } from "@/lib/text";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { MessageButton } from "./message-button";

type WallHeadProps = {
  profile: Profile;
  viewer: "self" | "member" | "guest";
  /** Whether they were around as the page was made; only members are told. */
  presence: Presence | undefined;
};

/** Whose wall it is, and what you can do about them. */
export function WallHead({ profile: initial, viewer, presence: first }: WallHeadProps) {
  const profile = useProfile(initial);
  const live = usePresence([profile.id], viewer === "member")?.get(profile.id);
  const presence = (useHydrated() && live) || first;
  return (
    <section
      aria-label="Profile"
      className="grid justify-items-center px-gutter text-center md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:justify-items-start md:gap-x-6.5 md:px-12 md:pt-5.5 md:text-left"
    >
      <Face profile={profile} online={presence?.online ?? false} />
      <div className="grid justify-items-center md:justify-items-start">
        <h1 className="mt-4 text-[36px]/[1.05] font-heavy tracking-[-0.032em] text-balance wrap-anywhere md:mt-0 md:text-[46px]/[1.05]">
          {profile.displayName}
        </h1>
        <Bio profile={profile} own={viewer === "self"} />
        <Counts profile={profile} />
        <p className="text-[14.5px]/[1.4] text-balance text-soft *:inline-block">
          {presence?.online ? (
            <Sentence>Online now</Sentence>
          ) : (
            presence?.lastSeenAt && (
              <Sentence>
                <LocalTime at={presence.lastSeenAt} format="active" />
              </Sentence>
            )
          )}
          <Sentence>
            Joined in <LocalTime at={profile.joinedAt} format="month" />
          </Sentence>
          {profile.followsMe && <Sentence>Follows you</Sentence>}
        </p>
      </div>
      <div className="mt-4.5 flex gap-2.5 *:min-w-31 md:mt-0">
        {viewer === "self" ? (
          <Button asChild variant="secondary">
            <Link href="/settings/profile">Edit wall</Link>
          </Button>
        ) : (
          // Guests see both; they take them to sign in.
          <>
            <FollowPill member={profile} signedIn={viewer === "member"} />
            <MessageButton username={profile.username} signedIn={viewer === "member"} />
          </>
        )}
      </div>
    </section>
  );
}

/** Kept whole, so a line never breaks inside it. */
function Sentence({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span>{children}.</span>{" "}
    </>
  );
}

function Face({ profile, online }: { profile: Profile; online: boolean }) {
  return (
    <span className="relative">
      <Avatar
        name={profile.displayName}
        src={profile.avatarUrl}
        size={96}
        className="block shadow-[0_0_0_5px_var(--frame),var(--shadow-thing)] dark:shadow-[0_0_0_4px_var(--frame),var(--shadow-thing)]"
      />
      {online && (
        <span
          aria-hidden
          className="absolute right-0.5 bottom-0.5 size-5.5 rounded-full border-4 border-(--frame) bg-here"
        />
      )}
    </span>
  );
}

/** Without one there's their username, which isn't news on your own wall. */
function Bio({ profile, own }: { profile: Profile; own: boolean }) {
  const words = profile.bio || (own ? null : `@${profile.username}`);
  if (!words) return <div className="h-2.25" />;
  return (
    <p className="mt-2.25 max-w-82.5 text-lead/[1.4] text-balance wrap-anywhere whitespace-pre-line text-soft md:max-w-115">
      {words}
    </p>
  );
}

const countStyle = "flex h-touch items-center gap-1.25 text-soft [&>b]:font-bold [&>b]:text-ink [&>b]:tabular-nums";

function Counts({ profile }: { profile: Profile }) {
  const { followerCount, followingCount, likesReceived } = profile;
  const base = `/u/${profile.username}`;
  return (
    <ul className="mt-1.5 flex flex-wrap justify-center gap-x-4.5 md:mt-1 md:justify-start">
      <li>
        <Link href={`${base}/followers`} className={cn(countStyle, "hover:text-ink")}>
          <b>{shortCount(followerCount)}</b> {followerCount === 1 ? "follower" : "followers"}
        </Link>
      </li>
      <li>
        <Link href={`${base}/following`} className={cn(countStyle, "hover:text-ink")}>
          <b>{shortCount(followingCount)}</b> following
        </Link>
      </li>
      <li className={countStyle}>
        <b>{shortCount(likesReceived)}</b> {likesReceived === 1 ? "like" : "likes"}
      </li>
    </ul>
  );
}
