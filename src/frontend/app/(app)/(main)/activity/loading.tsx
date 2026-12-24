import { ActivitySkeleton } from "@/components/activity/activity-skeleton";
import { ActivityTabs } from "@/components/activity/activity-tabs";
import { PageHeader } from "@/components/shell/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function ActivityLoading() {
  return (
    <PageSkeleton label="Loading activity">
      <PageHeader title="Activity" phoneBack="/" className="wide:mb-2.5" />
      <ActivityTabs />
      <ActivitySkeleton />
    </PageSkeleton>
  );
}
