"use client";

import { useEffect } from "react";
import { useReturnFocus } from "@/lib/use-return-focus";

type Field = HTMLInputElement | HTMLTextAreaElement;

/** For a field that opens to be written in: it takes the focus, its caret at the end, and gives it back once it closes. */
export function useOpenField(field: React.RefObject<Field | null>, opened = true) {
  const returnFocus = useReturnFocus(opened);
  useEffect(() => {
    const opening = field.current;
    if (!opened || !opening) return;
    opening.focus({ preventScroll: true });
    opening.setSelectionRange(opening.value.length, opening.value.length);
    // Focus alone would leave it under a bar pinned over it, since that's on screen.
    opening.scrollIntoView({ block: "nearest" });
    return returnFocus;
  }, [field, opened, returnFocus]);
}
