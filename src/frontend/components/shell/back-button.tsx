"use client";

import { useRouter } from "next/navigation";
import { BackIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/** Goes back, or to `fallback` when there's no history (a shared link). */
export function BackButton({ fallback, className }: { fallback: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className={cn("grid size-control shrink-0 place-items-center rounded-full hover:bg-say", className)}
    >
      <BackIcon />
      <span className="sr-only">Back</span>
    </button>
  );
}
