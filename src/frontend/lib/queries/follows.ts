"use client";

import { type Query, type QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import type { FollowState, Post, Profile } from "@/lib/api/types";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";
import { holdReads, updateCachedPerson, updateCachedPosts } from "./cache";
import { queryKeys } from "./keys";
import { isOlderThan, toggle } from "./toggle";

const followKey = (username: string) => `${username} follow`;

/** What was read of a spark, with the viewer's follow of its author as it's shown now if they pressed it since. */
export function keepFollow(shown: Post, read: Post, readFrom: number): Post {
  if (!isOlderThan(readFrom, followKey(read.author.username))) return read;
  return { ...read, author: { ...read.author, followedByMe: shown.author.followedByMe } };
}

/** A home feed showing only the people the viewer follows. */
function isFollowingFeed(query: Query) {
  const [, list, filter] = query.queryKey;
  return list === "feed" && (filter as { following?: boolean } | undefined)?.following === true;
}

export async function setFollowing(queryClient: QueryClient, username: string, on: boolean) {
  await toggle<FollowState>({
    key: followKey(username),
    on,
    holdReads() {
      const readAgain = [queryKeys.people, queryKeys.posts].map((key) => holdReads(queryClient, key));
      return () => readAgain.forEach((start) => start());
    },
    send: (following) => api<FollowState>(`/users/${username}/follow`, { method: following ? "PUT" : "DELETE" }),
    show(following, answer) {
      updateCachedPerson(queryClient, username, (person) => ({
        ...person,
        followedByMe: following,
        ...("followerCount" in person && {
          followerCount:
            answer?.followerCount ?? person.followerCount + Number(following) - Number(person.followedByMe),
        }),
      }));
      updateCachedPosts(
        queryClient,
        ({ author }) => author.username === username,
        (post) => ({ ...post, author: { ...post.author, followedByMe: following } }),
      );
    },
  });
  // The Following feed now has more or less in it; one on screen refetches.
  void queryClient.invalidateQueries({ queryKey: queryKeys.posts, predicate: isFollowingFeed });
  // So does the viewer's own profile, which counts who they follow.
  void queryClient.invalidateQueries({
    queryKey: queryKeys.people,
    predicate: ({ queryKey: [, kind, whose] }) => kind === "profile" && whose !== username,
  });
  // Lists of people are fetched afresh next time they're opened.
  void queryClient.invalidateQueries({ queryKey: queryKeys.people, refetchType: "none" });
}

/**
 * Following a member, from what the cache says about them now. The follow is
 * written back to the cache, so it shows in every list they're in and on
 * their profile. Guests are sent to sign in and back.
 */
export function useFollow(username: string, following: boolean, signedIn: boolean) {
  const router = useRouter();
  const queryClient = useQueryClient();

  function press() {
    if (signedIn) void setFollowing(queryClient, username, !following);
    else router.push(signInHref(here()));
  }

  return { following, toggle: press };
}

/** A profile from the cache, which the server's copy starts, so a follow made anywhere shows on it. */
export function useProfile(initial: Profile): Profile {
  const { data } = useQuery({
    queryKey: queryKeys.profile(initial.username),
    queryFn: () => api<Profile>(`/users/${initial.username}`),
    initialData: initial,
  });
  return data;
}
