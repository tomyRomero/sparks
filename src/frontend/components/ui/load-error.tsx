"use client";

import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

/** What Next.js hands an error.tsx: `retry` fetches the page again, where `reset` would only draw it again. */
export type ErrorPageProps = { error: unknown; retry: () => void };

type LoadErrorProps = {
  /** What didn't load: "This page didn't load". */
  title: string;
  retry: () => unknown;
  /** The heading's level; the page's own unless something above it already has that. */
  as?: "h1" | "h2";
  className?: string;
};

/** Says a page or a list didn't load, and loads it again on request. */
export function LoadError({ title, retry, as: Heading = "h1", className }: LoadErrorProps) {
  const [trying, startTrying] = useTransition();
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-4 px-6 py-24 text-center", className)}>
      <Heading className="font-display text-2xl font-semibold tracking-tight">{title}</Heading>
      <p className="max-w-sm text-muted">Sparks may be restarting. Try again in a moment.</p>
      <Button onClick={() => startTrying(async () => void (await retry()))} disabled={trying} aria-busy={trying}>
        {trying ? "Trying again…" : "Try again"}
      </Button>
    </div>
  );
}
