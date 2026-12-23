"use client";

import { LoaderCircle } from "lucide-react";
import { useLinkStatus } from "next/link";
import { cn } from "@/lib/utils";
import type { Icon } from "./icons";

/** A Link's icon that becomes a spinner while its page loads. Must be inside a Link. */
export function PendingIcon({ icon: LinkIcon, className }: { icon: Icon; className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span className="relative inline-flex shrink-0" aria-hidden>
      <LinkIcon className={cn(className, "transition-opacity", pending && "opacity-0")} />
      {/* It only spins while shown: a hidden animation still costs every frame. */}
      <LoaderCircle
        className={cn("absolute inset-0 size-full opacity-0 transition-opacity", pending && "animate-spin opacity-100")}
      />
    </span>
  );
}
