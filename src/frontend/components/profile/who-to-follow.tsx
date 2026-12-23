"use client";

import { useQuery } from "@tanstack/react-query";
import { FollowWord } from "@/components/posts/spark-end";
import { api } from "@/lib/api/client";
import type { Member } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { SUGGESTIONS_PATH } from "@/lib/suggestions";
import { PersonRow, PersonRows } from "./person-row";

/**
 * A few members worth following. From an empty Following feed, following one
 * refreshes the feed, so their sparks take this list's place.
 */
export function WhoToFollow({ initial }: { initial?: Member[] }) {
  const { data: members } = useQuery({
    queryKey: queryKeys.suggestions,
    queryFn: () => api<Member[]>(SUGGESTIONS_PATH),
    initialData: initial,
  });
  if (!members?.length) return null;
  return (
    <PersonRows
      aria-label="People to follow"
      className="wide:grid-cols-2 wide:gap-x-14 max-wide:[&>:nth-child(4)]:hidden"
    >
      {members.map((member) => (
        <PersonRow key={member.id} person={member}>
          <FollowWord member={member} />
        </PersonRow>
      ))}
    </PersonRows>
  );
}
