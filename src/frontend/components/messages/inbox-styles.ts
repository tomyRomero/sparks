/** The list scrolls with a phone's page; on a computer it scrolls by itself, beside the conversation. */
export const inboxStyle = "wide:flex wide:h-full wide:flex-col";

export const inboxHeadStyle =
  "sticky top-0 z-20 flex min-h-head shrink-0 items-center bg-wall px-gutter max-wide:in-data-scrolled:shadow-[0_1px_0_var(--line)] md:px-0 wide:min-h-18.5";

export const inboxFindStyle = "shrink-0 px-gutter pt-0.5 pb-2 md:px-0";

/** On a computer it reaches out a little, for the ground of the open conversation. */
export const inboxListStyle = "wide:-ml-3 wide:min-h-0 wide:flex-1 wide:overflow-y-auto wide:pb-4 wide:pl-3";

export const inboxRowStyle =
  "flex min-h-18 items-center gap-2.75 px-gutter py-3 md:px-0 wide:-ml-3 wide:rounded-ground wide:px-3";
