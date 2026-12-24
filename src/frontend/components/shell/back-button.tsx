"use client";

import { BackIcon } from "@/components/ui/icons";
import { useViewer } from "@/lib/auth/viewer-provider";
import { useGoBack } from "@/lib/use-go-back";
import { cn } from "@/lib/utils";

export function BackButton({ fallback, className }: { fallback: string; className?: string }) {
  const goBack = useGoBack(fallback);
  return (
    <button
      type="button"
      onClick={goBack}
      className={cn("grid size-control shrink-0 place-items-center rounded-full hover:bg-say", className)}
    >
      <BackIcon />
      <span className="sr-only">Back</span>
    </button>
  );
}

/** For a page without a title, where a member has the bar at the foot. */
export function GuestBackButton() {
  if (useViewer()) return null;
  return <BackButton fallback="/" className="-ml-3.5 md:-ml-3 wide:hidden" />;
}
