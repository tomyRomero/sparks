import { ProfileFormSkeleton } from "@/components/settings/profile-form";
import { Settings } from "@/components/settings/settings";
import { PageHeader } from "@/components/shell/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function SettingsLoading() {
  return (
    <PageSkeleton label="Loading your settings">
      <PageHeader title="Settings" back="/" className="wide:mb-2.5" />
      <Settings>
        <ProfileFormSkeleton />
      </Settings>
    </PageSkeleton>
  );
}
