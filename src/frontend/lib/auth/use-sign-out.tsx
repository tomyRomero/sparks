"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { api } from "@/lib/api/client";
import { useLeaveAsGuest } from "@/lib/auth/enter-leave";
import { expectSessionEnd } from "@/lib/auth/session-end";
import { hasDrafts } from "@/lib/compose-draft";
import { isWriting, showFailure } from "@/lib/show-error";
import { hasUnsentChats } from "@/lib/unsent-chat";
import { hasUnsentWords } from "@/lib/unsent-words";

const hasSomethingToLose = () => isWriting() || hasDrafts() || hasUnsentChats() || hasUnsentWords();

/** Asks first when something unsent would be lost. `signingOut` stays true until the next page renders. */
export function useSignOut() {
  const leaveAsGuest = useLeaveAsGuest();
  const [signingOut, setSigningOut] = useState(false);
  const [asking, setAsking] = useState(false);

  async function leave() {
    setSigningOut(true);
    // Requests still loading can hear of it before the answer is back.
    const listenAgain = expectSessionEnd();
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      listenAgain();
      setSigningOut(false);
      showFailure("Couldn’t sign out. Try again.");
      return;
    }
    leaveAsGuest("Signed out. See you soon.");
  }

  return {
    signingOut,
    signOut() {
      if (signingOut) return;
      if (hasSomethingToLose()) setAsking(true);
      else void leave();
    },
    question: (
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard what you wrote?"
        description="Something you haven’t posted, sent or saved goes when you sign out."
        confirmLabel="Sign out"
        cancelLabel="Stay"
        onConfirm={leave}
      />
    ),
  };
}
