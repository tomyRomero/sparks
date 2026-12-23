"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/shell/back-button";
import { OfflineStrip } from "@/components/shell/offline-strip";
import { Avatar } from "@/components/ui/avatar";
import { PageTop } from "@/components/ui/page-top";
import type { UserSummary } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** A round button that stands on the wall itself. */
export const wallButtonStyle = "bg-say shadow-[0_1px_4px_rgb(20_24_34/0.12)] hover:brightness-95";

// A phone's stays at the top, with the tabs under it (wall-tabs.tsx). On a computer it goes with the wall.
const barStyle = "z-20 flex h-head items-center gap-2.75 px-gutter max-md:sticky max-md:top-0";

type WallBarProps = {
  /** Where back goes when there's no history to go back to. */
  back: string;
  /** Whose wall it is, which a phone's bar says once their face has gone by under it. */
  member?: UserSummary;
  /** What stands at the other end. */
  children?: React.ReactNode;
};

export function WallBar({ back, member, children }: WallBarProps) {
  const edge = useRef<HTMLDivElement>(null);
  const past = useIsPast(edge);
  return (
    <>
      <PageTop />
      <header className={cn(barStyle, past && "max-md:bg-wall max-md:shadow-[0_1px_0_var(--line)]")}>
        <BackButton fallback={back} className={wallButtonStyle} />
        {past && member && (
          <p aria-hidden className="flex min-w-0 animate-fade items-center gap-2 text-lead font-bold md:hidden">
            <Avatar name={member.displayName} src={member.avatarUrl} size={32} />
            <span className="truncate">{member.displayName}</span>
          </p>
        )}
        {children && <div className="ml-auto">{children}</div>}
      </header>
      <OfflineStrip className="*:mt-2 max-md:*:mb-5 md:mx-12" />
      <div className="relative">
        {/* At the top of the window just as the face under this, 96px tall, is gone behind a bar of 58. */}
        <div ref={edge} className="absolute top-9.5 size-px" />
      </div>
    </>
  );
}

/** Whether the page has scrolled an element out at the top. */
function useIsPast(element: React.RefObject<HTMLElement | null>) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(([{ isIntersecting, boundingClientRect }]) =>
      setPast(!isIntersecting && boundingClientRect.top < 0),
    );
    watcher.observe(element.current!);
    return () => watcher.disconnect();
  }, [element]);
  return past;
}

/** The top of a list of people: whose it is, and back to their wall. */
export function PeopleBar({ member }: { member: UserSummary }) {
  const wall = `/u/${member.username}`;
  return (
    <>
      <PageTop />
      <header
        className={cn(
          barStyle,
          "max-md:in-data-scrolled:bg-wall max-md:in-data-scrolled:shadow-[0_1px_0_var(--line)] md:grid md:h-auto md:justify-items-start md:gap-5.5 md:px-12 md:pt-1.5",
        )}
      >
        <BackButton fallback={wall} className={cn(wallButtonStyle, "md:-ml-8")} />
        <Link href={wall} className="flex h-control max-w-full min-w-0 items-center gap-2.75 rounded-full">
          <Avatar name={member.displayName} src={member.avatarUrl} size={[40, 50]} />
          <h1 className="truncate text-[24px]/[1.2] font-heavy tracking-[-0.022em] md:text-[36px]/[1.2] md:tracking-[-0.03em]">
            {member.displayName}
          </h1>
        </Link>
      </header>
      <OfflineStrip className="*:mt-2 md:mx-12" />
    </>
  );
}
