import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChangePassword } from "@/components/settings/change-password";
import { DeleteAccount } from "@/components/settings/delete-account";
import { Devices } from "@/components/settings/devices";
import { settingsListStyle } from "@/components/settings/settings-section";
import { PageHeader } from "@/components/shell/page-header";
import { Empty } from "@/components/ui/empty";
import { serverGet } from "@/lib/api/server";
import type { Session } from "@/lib/api/types";
import { requireViewer } from "@/lib/auth/viewer";
import { getProfile } from "@/lib/profiles";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const viewer = await requireViewer("/settings/account");
  const [profile, sessions] = await Promise.all([
    getProfile(viewer.username),
    viewer.isDemo ? null : serverGet<Session[]>("/api/v1/users/me/sessions"),
  ]);
  if (!profile) notFound();

  return (
    <>
      <PageHeader title="Account" back="/settings/profile" className="wide:mb-2.5" />
      {!sessions ? (
        <Empty
          line="Everyone who tries the demo shares this account, so it can’t be changed or deleted."
          className="border-line wide:border-t"
        />
      ) : (
        <div className={settingsListStyle}>
          <ChangePassword />
          <Devices sessions={sessions} />
          <DeleteAccount sparks={profile.postCount} />
        </div>
      )}
    </>
  );
}
