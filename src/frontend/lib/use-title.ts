import { useEffect } from "react";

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
