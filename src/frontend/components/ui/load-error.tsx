"use client";

import { useTransition } from "react";
import { Button } from "./button";
import { Empty } from "./empty";

/** What Next.js hands an error.tsx: `retry` fetches the page again, where `reset` would only draw it again. */
export type ErrorPageProps = { error: unknown; retry: () => void };

type LoadErrorProps = {
  /** What didn't load: "This page didn't load." */
  title: string;
  retry: () => unknown;
  /** The heading's level; the page's own unless something above it already has that. */
  as?: "h1" | "h2";
  /** For what's in it: where on the page it starts. */
  className?: string;
};

/** Says a page or a list didn't load, and loads it again on request. */
export function LoadError({ title, retry, as = "h1", className }: LoadErrorProps) {
  const [trying, startTrying] = useTransition();
  return (
    <div role="alert">
      <Empty
        as={as}
        line={title}
        hint="Check your connection and try again."
        action={
          <Button onClick={() => startTrying(async () => void (await retry()))} disabled={trying} aria-busy={trying}>
            {trying ? "Trying again…" : "Try again"}
          </Button>
        }
        className={className}
      />
    </div>
  );
}
