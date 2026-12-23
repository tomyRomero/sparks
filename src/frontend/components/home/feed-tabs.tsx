"use client";

import { ShowMenu } from "@/components/posts/show-menu";
import { tabRowStyle, tabStyle } from "@/components/ui/tab-nav";
import { useViewer } from "@/lib/auth/viewer-provider";
import { type FeedFilter, feedHref, readFeedFilter, sameFilter, unfiltered } from "@/lib/feed";
import { usePageAddress } from "@/lib/page-address";
import { cn } from "@/lib/utils";

/**
 * What the feed shows, and a way to change it. It lives in the URL, rewritten
 * without a navigation, so a reload or a shared link shows the same thing.
 */
export function useFeedFilter() {
  const filter = readFeedFilter(usePageAddress().params, useViewer() !== null);
  function change(next: Partial<FeedFilter>) {
    window.history.replaceState(null, "", feedHref({ ...filter, ...next }));
  }
  return [filter, change] as const;
}

export function FeedTabs() {
  const viewer = useViewer();
  const [filter, change] = useFeedFilter();
  // A guest's home is the feed alone, unless a link brought them a filter to undo.
  if (!viewer && sameFilter(filter, unfiltered)) return null;
  return (
    <div role="group" aria-label="What the feed shows" className={cn(tabRowStyle, "mb-5 wide:mt-2.5 wide:mb-6")}>
      {viewer &&
        [false, true].map((following) => (
          <button
            key={String(following)}
            type="button"
            aria-pressed={filter.following === following}
            onClick={() => change({ following })}
            className={tabStyle(filter.following === following)}
          >
            {following ? "Following" : "Everyone"}
          </button>
        ))}
      <ShowMenu filter={filter} onChange={change} />
    </div>
  );
}
