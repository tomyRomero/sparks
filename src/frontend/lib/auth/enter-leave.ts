"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { CurrentUser } from "@/lib/api/types";
import { forgetAllDrafts } from "@/lib/compose-draft";
import { forgetAllSearches } from "@/lib/recent-searches";
import { forgetUnsentChats } from "@/lib/unsent-chat";
import { forgetAllWords, keepWordsOf } from "@/lib/unsent-words";

/** Starts from an empty cache, never the last member's likes and counts. */
export function useEnterAsMember() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (member: CurrentUser, to: string) => {
    queryClient.clear();
    keepWordsOf(member.id);
    router.replace(to);
    router.refresh();
  };
}

/** Goes home as a guest, with nothing of theirs left for whoever uses this browser next. */
export function useLeaveAsGuest() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return (goodbye: string) => {
    queryClient.clear();
    forgetAllSearches();
    forgetAllDrafts();
    forgetUnsentChats();
    forgetAllWords();
    toast.success(goodbye);
    router.replace("/");
    router.refresh();
  };
}
