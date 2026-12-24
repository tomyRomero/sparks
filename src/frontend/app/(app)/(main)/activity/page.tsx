import type { Metadata } from "next";
import { ActivityList } from "@/components/activity/activity-list";
import { MarkAllRead } from "@/components/activity/mark-all-read";
import { PageHeader } from "@/components/shell/page-header";
import { activityPath, readActivityFilter } from "@/lib/activity";
import { serverGet } from "@/lib/api/server";
import type { ActivityItem, CursorPage } from "@/lib/api/types";
import { requireViewer } from "@/lib/auth/viewer";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  const viewer = await requireViewer("/activity");
  const filter = readActivityFilter(await searchParams);
  const first = await serverGet<CursorPage<ActivityItem>>(`/api/v1${activityPath(filter)}`);

  return (
    <>
      <PageHeader title="Activity" phoneBack="/" className="wide:mb-2.5">
        <MarkAllRead />
      </PageHeader>
      <ActivityList
        initialFilter={filter}
        initial={first}
        now={new Date().toISOString()}
        viewerUsername={viewer.username}
      />
    </>
  );
}
