"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { expectSessionEnd } from "@/lib/auth/session-end";
import { forgetAllDrafts } from "@/lib/compose-draft";
import { forgetAllSearches } from "@/lib/recent-searches";
import { showFailure } from "@/lib/show-error";
import { forgetUnsentChats } from "@/lib/unsent-chat";
import { forgetAllWords } from "@/lib/unsent-words";

/** `signingOut` stays true until the next page renders, so the control never looks idle. */
export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      setSigningOut(false);
      showFailure("Couldn’t sign out. Try again.");
      return;
    }
    expectSessionEnd();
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

  return { signingOut, signOut };
}
