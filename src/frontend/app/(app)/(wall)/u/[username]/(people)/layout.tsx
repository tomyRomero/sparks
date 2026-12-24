import { notFound } from "next/navigation";
import { Wall } from "@/components/wall/wall";
import { PeopleBar } from "@/components/wall/wall-bar";
import { FollowTabs } from "@/components/wall/wall-tabs";
import { getProfile } from "@/lib/profiles";

export default async function PeopleLayout({ params, children }: LayoutProps<"/u/[username]">) {
  const profile = await getProfile((await params).username);
  if (!profile) notFound();

  return (
    <Wall>
      <PeopleBar member={profile} />
      <FollowTabs profile={profile} />
      {children}
    </Wall>
  );
}
