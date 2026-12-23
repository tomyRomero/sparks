"use client";

import Link from "next/link";
import { useCompose } from "./use-compose";

/** The way to a new spark: it opens over the page, and in a new tab it has a page of its own. */
export function ComposeLink(props: Omit<React.ComponentProps<typeof Link>, "href" | "onNavigate">) {
  const compose = useCompose();
  return (
    <Link
      {...props}
      href="/create"
      onNavigate={(event) => {
        if (!compose) return;
        event.preventDefault();
        compose.open();
      }}
    />
  );
}
