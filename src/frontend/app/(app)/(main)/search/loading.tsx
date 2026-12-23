import { PageBand } from "@/components/shell/page-band";
import { FindField } from "@/components/ui/find-field";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <PageSkeleton label="Loading search">
      <PageBand headClassName="px-gutter md:px-0">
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
