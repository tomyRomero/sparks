"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { api } from "@/lib/api/client";
import { expectSessionEnd } from "@/lib/auth/session-end";
import { forgetAllDrafts, hasDrafts } from "@/lib/compose-draft";
import { forgetAllSearches } from "@/lib/recent-searches";
import { isWriting, showFailure } from "@/lib/show-error";
import { forgetUnsentChats, hasUnsentChats } from "@/lib/unsent-chat";
import { forgetAllWords, hasUnsentWords } from "@/lib/unsent-words";

/** Something of theirs that signing out would delete, wherever it was written. */
const hasSomethingToLose = () => isWriting() || hasDrafts() || hasUnsentChats() || hasUnsentWords();

/**
 * Signs out, after asking when that loses something. `signingOut` stays true
 * until the next page renders, so the control never looks idle.
 */
export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);
  const [asking, setAsking] = useState(false);

  async function leave() {
    setSigningOut(true);
    // What's still loading can hear of it before the answer is back.
    const listenAgain = expectSessionEnd();
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      listenAgain();
      setSigningOut(false);
      showFailure("Couldn’t sign out. Try again.");
      return;
    }
    // Nothing of theirs stays for whoever uses this browser next.
    queryClient.clear();
    forgetAllSearches();
    forgetAllDrafts();
    forgetUnsentChats();
    forgetAllWords();
    toast.success("Signed out. See you soon.");
    router.replace("/");
    router.refresh();
  }

  return {
    signingOut,
    signOut() {
      if (signingOut) return;
      if (hasSomethingToLose()) setAsking(true);
      else void leave();
    },
    /** Put it beside the control. */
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
