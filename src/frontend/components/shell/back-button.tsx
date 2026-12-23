"use client";

import { BackIcon } from "@/components/ui/icons";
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
