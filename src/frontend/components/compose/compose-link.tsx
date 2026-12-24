"use client";

import Link from "next/link";
import { useComposeWindow } from "./use-compose-window";

export function ComposeLink(props: Omit<React.ComponentProps<typeof Link>, "href" | "onNavigate">) {
  const compose = useComposeWindow();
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
