"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { SparkObject } from "@/components/objects/spark-object";
import { Dialog } from "@/components/ui/dialog";
import { LocalTime } from "@/components/ui/local-time";
import { Skeleton } from "@/components/ui/skeleton";
import { tabRowStyle, tabStyle } from "@/components/ui/tab-nav";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/problem";
import type { CursorPage, Post } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { queryKeys } from "@/lib/queries/keys";
import { sparkTitle } from "@/lib/spark-text";
import { cn } from "@/lib/utils";

type SparkPickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  username: string;
  recipient: string;
  onPick: (post: Post) => void;
};

const lists = [
  { list: "posts", label: "Your sparks", empty: "You haven’t made a spark yet." },
  { list: "liked", label: "Liked", empty: "The sparks you like will be here." },
] as const;

const shelfStyle = "mt-4 grid grid-cols-3 gap-3";

/** The reader's own sparks and those they liked, on a shelf to pick one from. */
export function SparkPicker({ open, onOpenChange, username, recipient, onPick }: SparkPickerProps) {
  const [{ list, empty }, setShown] = useState<(typeof lists)[number]>(lists[0]);
  const query = useQuery({
    queryKey: queryKeys.sparkPicker(username, list),
    queryFn: () => api<CursorPage<Post>>(`/users/${username}/${list}?limit=21`),
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Share a spark with ${recipient}`}>
      <div role="group" aria-label="Which sparks" className={cn(tabRowStyle, "-mx-gutter md:-mx-7 md:px-7")}>
        {lists.map((option) => (
          <button
            key={option.list}
            type="button"
            aria-pressed={list === option.list}
            onClick={() => setShown(option)}
            className={tabStyle(list === option.list)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {query.isPending ? (
        <div aria-busy>
          <p role="status" className="sr-only">
            Loading sparks
          </p>
          <div className={cn(shelfStyle, "animate-appear")}>
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="aspect-square rounded-[18px]" />
            ))}
          </div>
        </div>
      ) : query.isError ? (
        <p role="alert" className="pt-5 text-body text-like">
          {errorMessage(query.error)}
        </p>
      ) : query.data.items.length === 0 ? (
        <p className="pt-5 text-body text-soft">{empty}</p>
      ) : (
        <ul className={shelfStyle}>
          {query.data.items.map((post) => (
            <li key={post.id} className="min-w-0">
              <button
                type="button"
                onClick={() => {
                  onPick(post);
                  onOpenChange(false);
                }}
                className="block w-full rounded-[18px] text-left"
              >
                <span className="sr-only">
                  {sparkTitle(post.kind, post.body)}
                  {list === "liked" && `, by ${post.author.displayName}`}.{" "}
                </span>
                <span aria-hidden className="block">
                  <SparkObject spark={post} size="small" className="rounded-[18px]!" />
                </span>
                <span className="mt-1.25 block truncate text-tiny/[1.35] text-soft">
                  {kindInfo(post.kind).label}, <LocalTime at={post.createdAt} format="spoken" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
