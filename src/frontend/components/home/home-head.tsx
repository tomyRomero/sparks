import { cookies } from "next/headers";
import { Suspense } from "react";
import { serverGet } from "@/lib/api/server";
import type { CurrentUser, CursorPage, Member, Post } from "@/lib/api/types";
import { getViewer } from "@/lib/auth/viewer";
import { feedPath, unfiltered } from "@/lib/feed";
import { firstVisitCookie, isFirstVisit, readHidden } from "@/lib/first-visit";
import { getProfile } from "@/lib/profiles";
import { SUGGESTIONS_PATH } from "@/lib/suggestions";
import { FirstVisit } from "./first-visit";
import { Hero, HeroFaces, HeroFacesSkeleton } from "./hero";
import { HomeTop } from "./home-top";
import { StartRow } from "./start-row";

/**
 * Home above its feed. It's the layout's, not the page's: a loading screen
 * would draw it twice, and a press on the first one is lost with it.
 */
export async function HomeHead() {
  const viewer = await getViewer();
  return (
    <>
      <HomeTop />
      {viewer ? (
        <>
          <StartRow viewer={viewer} />
          <FirstSteps viewer={viewer} />
        </>
      ) : (
        <Hero>
          <Suspense fallback={<HeroFacesSkeleton />}>
            <Authors />
          </Suspense>
        </Hero>
      )}
    </>
  );
}

/** For someone new, until they've done each thing or put it away. */
async function FirstSteps({ viewer }: { viewer: CurrentUser }) {
  const hidden = readHidden((await cookies()).get(firstVisitCookie(viewer.id))?.value);
  if (hidden.length === 2) return null;
  const profile = await getProfile(viewer.username);
  if (!profile || !isFirstVisit(profile)) return null;
  const suggestions = await serverGet<Member[]>(`/api/v1${SUGGESTIONS_PATH}`);
  return <FirstVisit profile={profile} suggestions={suggestions} hidden={hidden} />;
}

/** The first few people with sparks on home. */
async function Authors() {
  const { items } = await serverGet<CursorPage<Post>>(`/api/v1${feedPath(unfiltered)}`);
  const authors = new Map(items.map(({ author }) => [author.id, author]));
  return <HeroFaces people={[...authors.values()].slice(0, 5)} />;
}
