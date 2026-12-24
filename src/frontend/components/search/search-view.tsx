"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { KindMenu } from "@/components/posts/kind-menu";
import { GuestBackButton } from "@/components/shell/back-button";
import { PageBand } from "@/components/shell/page-band";
import { tabRowStyle } from "@/components/ui/tab-nav";
import { api } from "@/lib/api/client";
import type { CursorPage, Member, Post, SearchCounts } from "@/lib/api/types";
import { useViewer } from "@/lib/auth/viewer-provider";
import { queryKeys } from "@/lib/queries/keys";
import { rememberSearch } from "@/lib/recent-searches";
import { readSearch, type SearchState, sameSearch, searchHref, toTerm } from "@/lib/search";
import { takeSearchFocus } from "@/lib/search-focus";
import { cn } from "@/lib/utils";
import { HighlightProvider } from "./highlight";
import { PeopleResults } from "./people-results";
import { SearchForm } from "./search-form";
import { SearchStart } from "./search-start";
import { SearchTabs } from "./search-tabs";
import { SparkResults } from "./spark-results";

/** How long typing pauses before it searches. */
const SETTLE_MS = 250;

type SearchViewProps = {
  /** What the server rendered the results below for. */
  initialSearch: SearchState;
  sparks: CursorPage<Post> | undefined;
  members: CursorPage<Member> | undefined;
  counts: SearchCounts | undefined;
};

/** The URL follows without a navigation, so a reload or a shared link shows the same results. */
export function SearchView({ initialSearch, sparks, members, counts: initialCounts }: SearchViewProps) {
  const params = useSearchParams();
  const viewerId = useViewer()?.id;
  // From the URL rather than the props: going Back can land on a URL this
  // page rewrote, with the props of the one it started from.
  const [search, setSearch] = useState(() => readSearch(params));
  const [text, setText] = useState(search.q);
  const field = useRef<HTMLInputElement>(null);
  const fromServer = sameSearch(search, initialSearch);

  function update(patch: Partial<SearchState>) {
    const next = { ...search, ...patch };
    setSearch(next);
    window.history.replaceState(null, "", searchHref(next));
    document.title = next.q ? `“${next.q}” · Sparks` : "Search · Sparks";
  }

  const settle = useEffectEvent(() => {
    const q = toTerm(text);
    if (q !== search.q) update({ q });
  });
  useEffect(() => {
    const timer = window.setTimeout(settle, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [text]);

  // Sent here by the "/" shortcut, or opened on a computer with nothing typed yet.
  useEffect(() => {
    const input = field.current;
    if (input && (takeSearchFocus() || (!input.value && window.matchMedia("(pointer: fine)").matches))) {
      input.focus();
    }
  }, []);

  const counts = useQuery({
    queryKey: queryKeys.searchCounts(search.q),
    queryFn: () => api<SearchCounts>(`/search/counts?${new URLSearchParams({ q: search.q })}`),
    enabled: search.q !== "",
    initialData: search.q === initialSearch.q ? initialCounts : undefined,
    placeholderData: keepPreviousData,
  });

  function searchNow(term: string) {
    const q = toTerm(term);
    setText(q);
    update({ q });
    rememberSearch(viewerId, q);
  }

  const hasSparks = counts.data?.sparks !== 0 || search.kinds.length > 0;
  return (
    <>
      <PageBand headClassName="px-gutter md:px-0">
        <h1 className="sr-only">Search</h1>
        <GuestBackButton />
        <SearchForm
          ref={field}
          text={text}
          search={search}
          waiting={toTerm(text) !== search.q || (search.q !== "" && counts.isPlaceholderData)}
          onType={setText}
          onSearch={searchNow}
        />
      </PageBand>

      {search.q ? (
        <>
          <div className={cn(tabRowStyle, "mb-2 wide:mt-2.5 wide:mb-3")}>
            <SearchTabs search={search} counts={counts.data} onChange={(tab) => update({ tab })} />
            {search.tab === "sparks" && hasSparks && (
              <KindMenu selected={search.kinds} onChange={(kinds) => update({ kinds })} />
            )}
          </div>
          <HighlightProvider term={search.q}>
            {/* Opening a result keeps the search for next time. */}
            <div
              onClickCapture={(event) => {
                if (event.target instanceof Element && event.target.closest("a")) rememberSearch(viewerId, search.q);
              }}
            >
              {search.tab === "sparks" ? (
                <SparkResults q={search.q} kinds={search.kinds} initial={fromServer ? sparks : undefined} />
              ) : (
                <PeopleResults q={search.q} initial={fromServer ? members : undefined} />
              )}
            </div>
          </HighlightProvider>
        </>
      ) : (
        <SearchStart onSearch={searchNow} />
      )}
    </>
  );
}
