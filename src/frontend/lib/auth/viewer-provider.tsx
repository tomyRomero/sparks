"use client";

import { createContext, useContext } from "react";
import type { CurrentUser } from "@/lib/api/types";

type Visit = {
  viewer: CurrentUser | null;
  /** A visitor can try the demo here: see lib/auth/demo. */
  demo: boolean;
};

const Visit = createContext<Visit>({ viewer: null, demo: false });

export function ViewerProvider({ viewer, demo, children }: Visit & { children: React.ReactNode }) {
  return <Visit value={{ viewer, demo }}>{children}</Visit>;
}

/** The signed-in member, or null for a guest. */
export const useViewer = () => useContext(Visit).viewer;

export const useDemo = () => useContext(Visit).demo;
