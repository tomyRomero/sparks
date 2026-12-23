"use client";

import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api/client";
import type { LikeState } from "@/lib/api/types";
import { signInHref } from "@/lib/auth/return-path";
import { here } from "@/lib/auth/use-here";
import { updateCachedComment, updateCachedPost } from "./cache";
import { queryKeys } from "./keys";
import { toggle } from "./toggle";

export type LikeTarget = { kind: "post" | "comment"; id: number };

function setLiked(queryClient: QueryClient, { kind, id }: LikeTarget, on: boolean) {
  return toggle<LikeState>({
    key: `${kind} ${id} like`,
    on,
    send: (liked) => api<LikeState>(`/${kind}s/${id}/like`, { method: liked ? "PUT" : "DELETE" }),
    show: (liked, answer) => {
      const update = <T extends { likedByMe: boolean; likeCount: number }>(item: T): T => ({
        ...item,
        likedByMe: liked,
        likeCount: answer?.likeCount ?? item.likeCount + Number(liked) - Number(item.likedByMe),
      });
      if (kind === "comment") return updateCachedComment(queryClient, id, update);
      updateCachedPost(queryClient, id, update);
      // Which sparks these hold changed too; they load afresh next time they're opened.
      void queryClient.invalidateQueries({ predicate: isLikedList, refetchType: "none" });
    },
  });
}

const isLikedList = ({ queryKey }: { queryKey: readonly unknown[] }) =>
  queryKey[0] === queryKeys.posts[0] && queryKey.at(-1) === "liked";

export type LikeControl = ReturnType<typeof useLike>;

/**
 * Liking a spark or comment, from what the cache says about it now. The like
 * is written back to the cache, so it shows everywhere the item does. Guests
 * are sent to sign in and back.
 */
export function useLike(target: LikeTarget, state: LikeState, signedIn: boolean) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Goes up with every like, to replay the animation.
  const [burst, setBurst] = useState(0);

  function set(liked: boolean) {
    if (!signedIn) {
      router.push(signInHref(here()));
      return;
    }
    if (liked === state.liked) return;
    if (liked) setBurst((count) => count + 1);
    void setLiked(queryClient, target, liked);
  }

  return { state, burst, toggle: () => set(!state.liked), like: () => set(true) };
}
