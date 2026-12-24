"use client";

import { FollowWord } from "@/components/posts/follow";
import { PersonRow, PersonRows } from "@/components/profile/person-row";
import { ListFooter } from "@/components/ui/list-footer";
import type { CursorPage, Member } from "@/lib/api/types";
import { usePagedList } from "@/lib/queries/use-paged-list";
import { peopleStyle } from "./wall-styles";

type PeopleListProps = {
  initial: CursorPage<Member>;
  path: string;
  queryKey: readonly unknown[];
  /** Null for a guest. The viewer's own row has no button. */
  viewerId: number | null;
  empty: React.ReactNode;
};

export function PeopleList({ initial, path, queryKey, viewerId, empty }: PeopleListProps) {
  const { query, items } = usePagedList(path, queryKey, initial);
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
        <ListFooter query={query} loadingLabel="Loading more members" />
      </div>
    </>
  );
}
