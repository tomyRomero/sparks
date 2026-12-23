import { useEffect } from "react";

/** Names the tab while something is open over the page. */
export function useTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return;
    const before = document.title;
    document.title = `${title} · Sparks`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
