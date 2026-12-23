"use client";

import { useQuery } from "@tanstack/react-query";
import { FollowWord } from "@/components/posts/spark-end";
import { api } from "@/lib/api/client";
import type { Member } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { PersonRow } from "./person-row";

/**
 * A few members worth following, for an empty Following feed. Following
 * one refreshes the feed, so their sparks take this list's place.
 */
export function WhoToFollow() {
  const { data: members } = useQuery({
    queryKey: queryKeys.suggestions,
    queryFn: () => api<Member[]>("/users/me/suggestions?limit=5"),
  });
  if (!members?.length) return null;
  return (
    <ul aria-label="People to follow" className="grid gap-2 wide:grid-cols-2 wide:gap-x-14">
      {members.map((member) => (
        <PersonRow key={member.id} person={member}>
          <FollowWord member={member} />
        </PersonRow>
      ))}
    </ul>
  );
}
