"use client";

import { useState } from "react";
import { HighlightProvider, Marked } from "@/components/search/highlight";
import { ListStatus } from "@/components/ui/announce";
import { Avatar } from "@/components/ui/avatar";
import { FindField } from "@/components/ui/find-field";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api/problem";
import type { UserSummary } from "@/lib/api/types";
import { useMemberLookup } from "@/lib/queries/members";

type MemberPickerProps = {
  label: string;
  /** Shown before anything is typed; undefined while they load. */
  recent?: { members: UserSummary[] | undefined };
  /** One row per member: a button, or the member with an action beside them. */
  children: (member: UserSummary) => React.ReactNode;
};

export function MemberPicker({ label, recent, children: row }: MemberPickerProps) {
  const [text, setText] = useState("");
  const { term, query } = useMemberLookup(text);
  const typed = text.trim();
  // Keeps the last results while the next ones load.
  const found = typed ? query.data?.items : recent?.members;
  const waiting = typed ? !query.data || term !== typed : recent !== undefined && !recent.members;

  return (
    <div>
      <FindField
        label={label}
        placeholder="Name or username"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <ListStatus
        isNew
        shownFor={term}
        query={{
          data: query.data && { pages: [query.data] },
          isPlaceholderData: query.isPlaceholderData,
          hasNextPage: query.data?.nextCursor != null,
        }}
        noun={["person", "people"]}
      />
      <div className="mt-2 -mb-2">
        {typed && query.isError ? (
          <p role="alert" className="py-3 text-body text-like">
            {errorMessage(query.error)}
          </p>
        ) : found?.length ? (
          <HighlightProvider term={typed && term}>
            <ul>
              {found.map((member) => (
                <li key={member.id}>{row(member)}</li>
              ))}
            </ul>
          </HighlightProvider>
        ) : waiting ? (
          <RowsSkeleton />
        ) : (
          typed && <p className="py-3 text-body text-soft">No one matches “{term}”.</p>
        )}
      </div>
    </div>
  );
}

const lineStyle = "flex min-h-15.5 items-center gap-2.75 py-2 text-left";

type MemberLineProps = {
  member: UserSummary;
  /** Shown instead of their username. */
  note?: React.ReactNode;
  children?: React.ReactNode;
};

export function MemberLine({ member, note, children }: MemberLineProps) {
  return (
    <span className={lineStyle}>
      <Avatar name={member.displayName} src={member.avatarUrl} size={[46, 50]} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-name font-bold">
          <Marked text={member.displayName} />
        </span>
        <span className="block truncate text-small/[1.35] text-soft">{note ?? `@${member.username}`}</span>
      </span>
      {children}
    </span>
  );
}

function RowsSkeleton() {
  return (
    <div className="animate-appear" aria-hidden>
      {[0, 1, 2].map((index) => (
        <div key={index} className={lineStyle}>
          <Skeleton className="size-11.5 rounded-full wide:size-12.5" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}
