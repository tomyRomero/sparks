"use client";

import { useTransition } from "react";
import { Button } from "./button";
import { Empty } from "./empty";

/** What Next.js gives an error.tsx. `retry` fetches the page again, where `reset` would only draw it again. */
export type ErrorPageProps = { error: unknown; retry: () => void };

type LoadErrorProps = {
  title: string;
  retry: () => unknown;
  /** h2 where something above it is already the page's heading. */
  as?: "h1" | "h2";
  className?: string;
};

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
