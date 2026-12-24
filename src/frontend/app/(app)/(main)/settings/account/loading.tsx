import { SettingsSection, settingsListStyle } from "@/components/settings/settings-section";
import { PageHeader } from "@/components/shell/page-header";
import { PageSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function AccountLoading() {
  return (
    <PageSkeleton label="Loading your account">
      <PageHeader title="Account" back="/settings/profile" className="wide:mb-2.5" />
      <div className={settingsListStyle}>
        <SettingsSection title="Password">
          <div className="grid gap-2">
            <Skeleton className="my-[2.75px] h-3.5 w-32" />
            <Skeleton className="h-form rounded-field" />
          </div>
          <div className="grid gap-2">
            <Skeleton className="my-[2.75px] h-3.5 w-28" />
            <Skeleton className="h-form rounded-field" />
            <Skeleton className="my-[3.5px] h-3.5 w-37" />
          </div>
          <Skeleton className="h-form w-49 rounded-full" />
        </SettingsSection>
      </div>
    </PageSkeleton>
  );
}
