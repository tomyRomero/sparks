"use client";

import { useViewer } from "@/lib/auth/viewer-provider";
import { usePageAddress } from "@/lib/page-address";
import { WallBar } from "./wall-bar";
import { WallMenu } from "./wall-menu";
import { HungSkeleton, PeopleSkeleton, WallHeadSkeleton } from "./wall-skeletons";
import { WallTabs } from "./wall-tabs";

/** A wall while it loads. What's known already stands there: its tabs, and on your own wall, you. */
export function WallOnItsWay() {
  const viewer = useViewer();
  const [, , username, tab] = usePageAddress().pathname.split("/");
  if (tab === "followers" || tab === "following") {
    return (
      <>
        <WallBar back={`/u/${username}`} />
        <div className="mt-17.5 md:mt-35">
          <PeopleSkeleton />
        </div>
      </>
    );
  }
  const you = viewer?.username === username ? viewer : undefined;
  return (
    <>
      <WallBar back="/" member={you}>
        {you && <WallMenu />}
      </WallBar>
      <WallHeadSkeleton member={you} />
      <WallTabs username={username} />
      <HungSkeleton />
    </>
  );
}
