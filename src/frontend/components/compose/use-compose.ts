"use client";

import { createContext, useContext, useEffect } from "react";
import type { Post } from "@/lib/api/types";

type Compose = {
  /** Opens the composer over the page. */
  open: () => void;
  /** Goes home, where the new spark stands first. */
  showPosted: (post: Post) => void;
  /** The spark on its way there. */
  arriving: number | null;
  arrived: () => void;
};

export const ComposeContext = createContext<Compose | null>(null);

/** The composer over the page, for a member. */
export const useCompose = () => useContext(ComposeContext);

/** Gives a spark the focus once it stands where its writer was taken to see it. */
export function useArrival(postId: number, spark: React.RefObject<HTMLElement | null>) {
  const compose = useCompose();
  const here = compose?.arriving === postId;
  useEffect(() => {
    const element = spark.current;
    if (!here || !element) return;
    window.scrollTo({ top: 0 });
    element.setAttribute("tabindex", "-1");
    element.focus({ preventScroll: true });
    compose.arrived();
  }, [here, spark, compose]);
}
