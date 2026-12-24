import { FollowWord } from "@/components/posts/follow";
import { PersonRow, PersonRows } from "@/components/profile/person-row";
import { Skeleton } from "@/components/ui/skeleton";
import type { CursorPage, Member } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { memberSearchPath } from "@/lib/search";
import { cn } from "@/lib/utils";
import { ResultList } from "./result-list";

const peopleStyle = "px-gutter md:px-0 wide:grid-cols-2 wide:gap-x-14";

export function PeopleResults({ q, initial }: { q: string; initial: CursorPage<Member> | undefined }) {
  const signedIn = useViewer() !== null;
  return (
    <ResultList
      q={q}
      path={memberSearchPath(q)}
      queryKey={queryKeys.members(q)}
      initial={initial}
      noun={["person", "people"]}
      hint="Try a shorter word, or a username."
      loading={<PeopleSkeleton />}
    >
      {(people) => (
        <PersonRows className={peopleStyle}>
          {people.map((person) => (
            <PersonRow key={person.id} person={person} inSearch>
              <FollowWord member={person} signedIn={signedIn} />
            </PersonRow>
          ))}
        </PersonRows>
      )}
    </ResultList>
  );
}

function PeopleSkeleton() {
  return (
    <PersonRows aria-hidden className={cn(peopleStyle, "animate-appear")}>
      {["w-32", "w-24", "w-40", "w-28"].map((name) => (
        <li key={name} className="flex items-center gap-2.75">
          <Skeleton className="size-11.5 shrink-0 rounded-full wide:size-12.5" />
          <span className="grid gap-2">
            <Skeleton className={cn("h-3.5", name)} />
            <Skeleton className="h-3 w-22" />
            <Skeleton className="h-3 w-44" />
          </span>
        </li>
      ))}
    </PersonRows>
  );
}
