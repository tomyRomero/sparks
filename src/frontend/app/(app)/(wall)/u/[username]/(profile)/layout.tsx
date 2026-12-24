import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Wall } from "@/components/wall/wall";
import { WallBar } from "@/components/wall/wall-bar";
import { WallHead } from "@/components/wall/wall-head";
import { WallMenu } from "@/components/wall/wall-menu";
import { WallTabs } from "@/components/wall/wall-tabs";
import { serverGetOrNull } from "@/lib/api/server";
import type { Presence } from "@/lib/api/types";
import { getViewer } from "@/lib/auth/viewer";
import { getProfile } from "@/lib/profiles";
import { excerpt } from "@/lib/text";

export async function generateMetadata({ params }: LayoutProps<"/u/[username]">): Promise<Metadata> {
  const profile = await getProfile((await params).username);
  if (!profile) return { title: "Nothing here" };
  return {
    title: `${profile.displayName} (@${profile.username})`,
    description: profile.bio ? excerpt(profile.bio, 160) : `${profile.displayName}'s sparks on Sparks.`,
  };
}

export default async function WallLayout({ params, children }: LayoutProps<"/u/[username]">) {
  const { username } = await params;
  const [viewer, profile] = await Promise.all([getViewer(), getProfile(username)]);
  if (!profile) notFound();
  const as = !viewer ? "guest" : viewer.id === profile.id ? "self" : "member";
  const presence = as === "member" ? await serverGetOrNull<Presence[]>(`/api/v1/presence?ids=${profile.id}`) : null;

  return (
    <Wall>
      <WallBar back="/" member={profile}>
        {as === "self" && <WallMenu />}
      </WallBar>
      <WallHead profile={profile} viewer={as} presence={presence?.[0]} />
      <WallTabs username={profile.username} />
      {children}
    </Wall>
  );
}
