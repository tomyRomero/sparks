import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import type { Conversation } from "@/lib/api/types";
import { showError } from "@/lib/show-error";

/** Opens the talk with a member, starting one if there's none. */
export function useOpenChat(onOpened?: () => void) {
  const router = useRouter();
  /** Who the talk being opened is with. */
  const [opening, setOpening] = useState<string | null>(null);

  async function openChat(username: string) {
    setOpening(username);
    try {
      const { id } = await api<Conversation>("/conversations", { method: "POST", json: { username } });
      onOpened?.();
      router.push(`/messages/${id}`);
    } catch (error) {
      showError(error);
    } finally {
      setOpening(null);
    }
  }

  return { opening, openChat };
}
