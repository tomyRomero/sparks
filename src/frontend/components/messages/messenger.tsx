"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { cn } from "@/lib/utils";

/** Wide screens show both panes; narrow ones show the inbox until a conversation opens. */
export function Messenger({ inbox, children }: { inbox: React.ReactNode; children: React.ReactNode }) {
  const open = useSelectedLayoutSegment() !== null;
  return (
    <main
      id="main"
      className="mx-auto flex h-dvh w-full min-w-0 md:w-column wide:mx-0 wide:h-[calc(100dvh-3rem)] wide:w-auto wide:translate-y-6"
    >
      <div className={cn("min-w-0 flex-col wide:flex wide:w-[344px] wide:flex-none", open ? "hidden" : "flex flex-1")}>
        {inbox}
      </div>
      <div className={cn("min-w-0 flex-1 wide:flex", open ? "flex" : "hidden")}>{children}</div>
    </main>
  );
}
