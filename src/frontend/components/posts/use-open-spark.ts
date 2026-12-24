"use client";

import { createContext, useContext } from "react";
import type { Post, SharedSpark } from "@/lib/api/types";

export type OpenOptions = {
  toTalk?: boolean;
  editing?: boolean;
};

export type OpenSparkOver = (post: Post | SharedSpark, options?: OpenOptions) => void;

export const OpenSparkContext = createContext<OpenSparkOver | null>(null);

/** Null where there's no window to open it in. */
export const useOpenSpark = () => useContext(OpenSparkContext);
