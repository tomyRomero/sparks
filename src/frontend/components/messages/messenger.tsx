"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { cn } from "@/lib/utils";

/** The list with a conversation beside it; where there's room for one, the list until a conversation opens. */
export function Messenger({ inbox, children }: { inbox: React.ReactNode; children: React.ReactNode }) {
  const open = useSelectedLayoutSegment() !== null;
  return (
    <main
      id="main"
      className="mx-auto w-full min-w-0 md:w-column wide:mx-0 wide:mt-6 wide:grid wide:h-[calc(100dvh-3rem)] wide:w-auto wide:grid-cols-[21.5rem_minmax(0,1fr)] wide:gap-x-6 wide:has-data-none-yet:block"
    >
      <div className={cn("peer wide:min-h-0", open ? "max-wide:hidden" : "max-wide:pb-22.5")}>{inbox}</div>
      <div className={cn("wide:min-h-0", !open && "max-wide:hidden wide:peer-has-data-none-yet:hidden")}>
        {children}
      </div>
    </main>
  );
}
