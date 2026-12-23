import { SparkObject } from "@/components/objects/spark-object";
import type { Spark } from "@/components/objects/spark";
import { kindInfo } from "@/lib/kinds";
import { sparkTitle } from "@/lib/spark-text";
import { cn } from "@/lib/utils";

/** A spark in one line, for something about it: the thing small, what it's called and whose it is. */
export function SparkLine({ spark, className }: { spark: Spark; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div aria-hidden className="w-14 shrink-0 wide:w-18">
        <SparkObject spark={spark} size="small" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-name font-bold">{sparkTitle(spark.kind, spark.body)}</p>
        <p className="truncate text-small/[1.35] text-soft">
          {kindInfo(spark.kind).label} by {spark.author.displayName}
        </p>
      </div>
    </div>
  );
}
