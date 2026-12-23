"use client";

import { useState } from "react";
import { ConfirmDialog } from "./confirm-dialog";

/** The way out of something being written: at once, or after asking when words would be lost. */
export function useDiscard(onLeave: () => void) {
  const [asking, setAsking] = useState(false);
  return {
    leave: (unsent: boolean) => (unsent ? setAsking(true) : onLeave()),
    /** Put it anywhere in what's being left. */
    question: (
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard what you wrote?"
        description="It hasn’t been saved, and this can’t be undone."
        confirmLabel="Discard"
        cancelLabel="Keep writing"
        onConfirm={onLeave}
      />
    ),
  };
}
