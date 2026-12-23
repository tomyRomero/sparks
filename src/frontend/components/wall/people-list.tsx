"use client";

import { FollowWord } from "@/components/posts/follow";
import { PersonRow, PersonRows } from "@/components/profile/person-row";
import { ListFooter } from "@/components/ui/list-footer";
import type { Member, OpaquePage } from "@/lib/api/types";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { peopleStyle } from "./wall-styles";

type PeopleListProps = {
  initial: OpaquePage<Member>;
  path: string;
  queryKey: readonly unknown[];
  /** The signed-in member, who has nothing to press on their own row; null for a guest. */
  viewerId: number | null;
  empty: React.ReactNode;
};

/** A paged list of members, each with a follow. */
export function PeopleList({ initial, path, queryKey, viewerId, empty }: PeopleListProps) {
  const { query, items } = usePagedList<Member, string>(path, queryKey, initial);
  if (items.length === 0) return empty;
  return (
    <>
      <PersonRows className={peopleStyle}>
        {items.map((member) => (
          <PersonRow key={member.id} person={member}>
            {member.id !== viewerId && <FollowWord member={member} signedIn={viewerId !== null} />}
          </PersonRow>
        ))}
      </PersonRows>
      <div className="md:px-12">
        <ListFooter
          hasNextPage={query.hasNextPage}
          isFetchingNextPage={query.isFetchingNextPage}
          failed={query.isFetchNextPageError}
          fetchNextPage={query.fetchNextPage}
          loadingLabel="Loading more members"
        />
      </div>
    </>
  );
}
