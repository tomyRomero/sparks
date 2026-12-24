import { OpenSparkSkeleton } from "@/components/posts/post-skeletons";
import { SparkFrame } from "@/components/posts/spark-frame";
import { PageSkeleton } from "@/components/ui/skeleton";

export default function SparkLoading() {
  return (
    <PageSkeleton label="Loading the spark">
      <SparkFrame>
        <OpenSparkSkeleton />
      </SparkFrame>
    </PageSkeleton>
  );
}
