"use client";

import { useQuery } from "@tanstack/react-query";
import { FollowWord } from "@/components/posts/follow";
import { api } from "@/lib/api/client";
import type { Member } from "@/lib/api/types";
import { queryKeys } from "@/lib/queries/keys";
import { SUGGESTIONS_PATH } from "@/lib/suggestions";
import { useHydrated } from "@/lib/use-hydrated";
import { PersonRow, PersonRows } from "./person-row";

export const WHO_TO_FOLLOW = "who-to-follow";

/** On an empty Following feed, following someone refreshes the feed and their sparks replace this list. */
export function WhoToFollow({ initial }: { initial?: Member[] }) {
  const { data: members } = useQuery({
    queryKey: queryKeys.suggestions,
    queryFn: () => api<Member[]>(SUGGESTIONS_PATH),
    initialData: initial,
  });
  // The page can hydrate after another list has filled the cache, where the server drew none.
  const hydrated = useHydrated();
  if (!members?.length || !(hydrated || initial)) return null;
  return (
    <PersonRows
      id={WHO_TO_FOLLOW}
      aria-label="People to follow"
      // Room for two lines of bio, to line up the names in a row.
      className="wide:grid-cols-2 wide:gap-x-14 wide:[&_p]:min-h-[2.7em] max-wide:[&>:nth-child(4)]:hidden"
    >
      {members.slice(0, 4).map((member) => (
        <PersonRow key={member.id} person={member}>
          <FollowWord member={member} />
        </PersonRow>
      ))}
    </PersonRows>
  );
}
