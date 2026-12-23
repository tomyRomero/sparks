import Link from "next/link";
import { BackButton } from "@/components/shell/back-button";
import { OfflineStrip } from "@/components/shell/offline-strip";
import { Avatar } from "@/components/ui/avatar";
import { PageTop } from "@/components/ui/page-top";
import type { UserSummary } from "@/lib/api/types";

/** A round button that stands on the wall itself. */
export const wallButtonStyle = "bg-say shadow-[0_1px_4px_rgb(20_24_34/0.12)] hover:brightness-95";

type WallBarProps = {
  /** Where back goes when there's no history to go back to. */
  back: string;
  /** What stands at the other end. */
  children?: React.ReactNode;
};

/** The buttons at the top of a wall, which stay as the wall goes by under them. */
export function WallBar({ back, children }: WallBarProps) {
  return (
    <>
      <PageTop />
      <header className="pointer-events-none sticky top-0 z-20 flex justify-between px-gutter pt-2 *:pointer-events-auto">
        <BackButton fallback={back} className={wallButtonStyle} />
        {children}
      </header>
      <OfflineStrip className="*:mt-2 md:mx-12" />
    </>
  );
}

/** The top of a list of people: whose it is, and back to their wall. */
export function PeopleBar({ member }: { member: UserSummary }) {
  const wall = `/u/${member.username}`;
  return (
    <>
      <WallBar back={wall} />
      {/* Beside the button, but it goes with the page. */}
      <div className="-mt-11.5 pr-gutter pl-18.5 md:-mt-11">
        <Link href={wall} className="flex h-control w-fit max-w-full items-center gap-2.75 rounded-full">
          <Avatar name={member.displayName} src={member.avatarUrl} size={[40, 50]} />
          <h1 className="truncate text-[24px]/[1.2] font-heavy tracking-[-0.022em] md:text-[36px]/[1.2] md:tracking-[-0.03em]">
            {member.displayName}
          </h1>
        </Link>
      </div>
    </>
  );
}
