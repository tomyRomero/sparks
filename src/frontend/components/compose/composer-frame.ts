/**
 * The spark stands beside the form once there's room. Until then it's between
 * the kinds and the tools, in one column.
 */
export const composerFrame = {
  form: "relative flex flex-1 flex-col @feed:grid @feed:min-h-full @feed:grid-cols-[26.5rem_minmax(0,1fr)] @feed:grid-rows-[auto_auto_1fr_auto]",
  head: "sticky top-0 z-10 grid h-15.5 shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-wall px-gutter shadow-[0_1px_0_var(--line)] @feed:static @feed:h-21 @feed:grid-cols-[1fr_auto] @feed:pr-5.5 @feed:pl-6.5 @feed:shadow-none",
  panel:
    "border-t border-line px-gutter pt-3.5 @feed:col-start-2 @feed:row-[1/-1] @feed:grid @feed:content-center @feed:overflow-y-auto @feed:border-0 @feed:bg-say @feed:px-15 @feed:py-8.5 @feed:contain-size",
};

export const composerHeading = "text-[17px]/[1.2] font-heavy @feed:text-[24px] @feed:tracking-[-0.02em]";
