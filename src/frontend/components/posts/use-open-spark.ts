"use client";

import { createContext, useContext } from "react";
import type { Post, SharedSpark } from "@/lib/api/types";

export type OpenOptions = {
  /** Start at its comments. */
  toTalk?: boolean;
  /** Start with its words ready to change. */
  editing?: boolean;
};

export type OpenSparkOver = (post: Post | SharedSpark, options?: OpenOptions) => void;

/** Filled by SparkWindowProvider. */
export const OpenSparkContext = createContext<OpenSparkOver | null>(null);

/** Opens a spark in a window over the page. Null where nothing holds that window. */
export const useOpenSpark = () => useContext(OpenSparkContext);
