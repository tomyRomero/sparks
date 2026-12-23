"use client";

import { useState } from "react";
import { ConfirmDialog } from "./confirm-dialog";

const lost = {
  title: "Discard what you wrote?",
  description: "It hasn’t been saved, and this can’t be undone.",
  confirmLabel: "Discard",
};
const kept = {
  title: "Leave it for now?",
  description: "It’s saved in this browser, and here when you come back.",
  confirmLabel: "Leave",
  harmless: true,
};

/**
 * The way out of something being written: at once, or after asking when there
 * are words in it. `saved` when leaving loses nothing.
 */
export function useDiscard(onLeave: () => void, saved = false) {
  const [asking, setAsking] = useState(false);
  return {
    leave: (unsent: boolean) => (unsent ? setAsking(true) : onLeave()),
    /** Put it anywhere in what's being left. */
    question: (
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        {...(saved ? kept : lost)}
        cancelLabel="Keep writing"
        onConfirm={onLeave}
      />
    ),
  };
}
