import { GuestBackButton } from "@/components/shell/back-button";
import { PageBand } from "@/components/shell/page-band";
import { FindField } from "@/components/ui/find-field";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <PageSkeleton label="Loading search">
      <PageBand headClassName="px-gutter md:px-0">
        <GuestBackButton />
        <FindField
          label="Search sparks and people"
          placeholder="Search sparks and people"
          large
          disabled
          className="flex-1"
        />
      </PageBand>
    </PageSkeleton>
  );
}
