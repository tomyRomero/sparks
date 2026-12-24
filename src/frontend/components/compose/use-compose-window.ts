"use client";

import { createContext, useContext, useEffect } from "react";
import type { Post } from "@/lib/api/types";

type Compose = {
  open: () => void;
  /** Goes home, where the new spark is first. */
  showPosted: (post: Post) => void;
  /** The new spark's id, until home shows it. */
  arriving: number | null;
  arrived: () => void;
};

export const ComposeWindowContext = createContext<Compose | null>(null);

export const useComposeWindow = () => useContext(ComposeWindowContext);

/** Focuses a new spark once home shows it. */
export function useFocusNewSpark(postId: number, spark: React.RefObject<HTMLElement | null>) {
  const compose = useComposeWindow();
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
