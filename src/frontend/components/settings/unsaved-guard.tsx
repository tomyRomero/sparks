"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useDiscard } from "@/components/ui/discard";

type UnsavedGuardProps = { unsaved: boolean; onDiscard: () => void };

/** While something isn't saved, following a link or closing the tab asks first. */
export function UnsavedGuard({ unsaved, onDiscard }: UnsavedGuardProps) {
  const router = useRouter();
  const next = useRef("");
  const { leave, question } = useDiscard(() => {
    onDiscard();
    router.push(next.current);
  });
  const ask = useRef(leave);
  useEffect(() => {
    ask.current = leave;
  });

  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const href = linkFollowed(event);
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      next.current = href;
      ask.current(true);
    };
    window.addEventListener("beforeunload", onUnload);
    // Before the link itself hears of it.
    window.addEventListener("click", onClick, { capture: true });
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("click", onClick, { capture: true });
    };
  }, [unsaved]);

  return question;
}

/** Where a click is about to take this tab, if it leaves the page. */
function linkFollowed(event: MouseEvent): string | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const href = (event.target as Element).closest?.("a[href]")?.getAttribute("href");
  // A new spark opens over the page, which keeps what's in it.
  return href?.startsWith("/") && href !== "/create" ? href : null;
}
