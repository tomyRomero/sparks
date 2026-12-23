"use client";

import { WarningIcon } from "@/components/ui/icons";
import { useOffline } from "@/lib/use-offline";

/** Says why nothing changes any more. It comes and goes by itself. */
export function OfflineStrip({ className }: { className?: string }) {
  const offline = useOffline();
  return (
    <div role="status" className={className}>
      {offline && (
        <p className="flex min-h-control items-center justify-center gap-2.25 bg-say px-gutter py-2 text-label/[1.35] font-semibold md:mb-3.5 md:rounded-full">
          <WarningIcon className="size-5 stroke-[2.2]" />
          You’re offline. This is what was here before.
        </p>
      )}
    </div>
  );
}
