"use client";

import { useEffect } from "react";
import { useReturnFocus } from "@/lib/use-return-focus";

type Field = HTMLInputElement | HTMLTextAreaElement;

/** Focuses a field that has just opened, and gives the focus back once it closes. */
export function useOpenField(field: React.RefObject<Field | null>, opened = true) {
  const returnFocus = useReturnFocus(opened);
  useEffect(() => {
    const opening = field.current;
    if (!opened || !opening) return;
    opening.focus({ preventScroll: true });
    opening.setSelectionRange(opening.value.length, opening.value.length);
    // Focus alone can leave it under a pinned bar.
    opening.scrollIntoView({ block: "nearest" });
    return returnFocus;
  }, [field, opened, returnFocus]);
}
