import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileForm } from "@/components/settings/profile-form";
import { Settings } from "@/components/settings/settings";
import { PageHeader } from "@/components/shell/page-header";
import { requireViewer } from "@/lib/auth/viewer";
import { getProfile } from "@/lib/profiles";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const viewer = await requireViewer("/settings/profile");
  // The profile, not the session, holds the bio.
  const profile = await getProfile(viewer.username);
  if (!profile) notFound();

  return (
    <>
      <PageHeader title="Settings" back={`/u/${viewer.username}`} className="wide:mb-2.5" />
      <Settings>
        <ProfileForm profile={profile} />
      </Settings>
    </>
  );
}
