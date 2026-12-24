// Set by the "/" shortcut on another page, for the search box to take focus
// when the search page arrives. Lives for the tab, like the router.
let wanted = false;

export function focusSearchOnArrival() {
  wanted = true;
}

/** Whether the box should take focus now; asking clears it. */
export function takeSearchFocus(): boolean {
  const was = wanted;
  wanted = false;
  return was;
}

/** How the shortcut finds the search box on the search page. */
export const SEARCH_BOX_ID = "search-box";
