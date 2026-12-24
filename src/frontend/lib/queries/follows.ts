"use client";

import { type Query, type QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import type { FollowState, Profile } from "@/lib/api/types";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";
import { holdReads, updateCachedPerson, updateCachedPosts } from "./cache";
import { queryKeys } from "./keys";
import { toggle } from "./toggle";

/** A home feed showing only the people the viewer follows. */
function isFollowingFeed(query: Query) {
  const [, list, filter] = query.queryKey;
  return list === "feed" && (filter as { following?: boolean } | undefined)?.following === true;
}

async function setFollowing(queryClient: QueryClient, username: string, on: boolean) {
  await toggle<FollowState>({
    key: `${username} follow`,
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
  // The viewer's own profile counts who they follow.
  void queryClient.invalidateQueries({
    queryKey: queryKeys.people,
    predicate: ({ queryKey: [, kind, whose] }) => kind === "profile" && whose !== username,
  });
  // Lists of people are fetched afresh next time they're opened.
  void queryClient.invalidateQueries({ queryKey: queryKeys.people, refetchType: "none" });
}

export function useFollow(username: string, following: boolean, signedIn: boolean) {
  const router = useRouter();
  const queryClient = useQueryClient();

  return function toggleFollow() {
    if (signedIn) void setFollowing(queryClient, username, !following);
    else router.push(signInHref(here()));
  };
}

/** Reads the profile from the cache, where a follow made anywhere shows. */
export function useProfile(initial: Profile): Profile {
  const { data } = useQuery({
    queryKey: queryKeys.profile(initial.username),
    queryFn: () => api<Profile>(`/users/${initial.username}`),
    initialData: initial,
  });
  return data;
}
