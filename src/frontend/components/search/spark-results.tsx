import { SparkObject } from "@/components/objects/spark-object";
import { SparkLink } from "@/components/posts/spark-link";
import { LocalTime } from "@/components/ui/local-time";
import { Skeleton } from "@/components/ui/skeleton";
import type { CursorPage, Post, SparkKind } from "@/lib/api/types";
import { kindInfo } from "@/lib/kinds";
import { queryKeys } from "@/lib/queries/keys";
import { sparkSearchPath } from "@/lib/search";
import { foundWords } from "@/lib/spark-text";
import { Marked } from "./highlight";
import { ResultList } from "./result-list";

type SparkResultsProps = {
  q: string;
  kinds: SparkKind[];
  initial: CursorPage<Post> | undefined;
};

/** The sparks a search found: a row each, or three across on a computer. */
export function SparkResults({ q, kinds, initial }: SparkResultsProps) {
  return (
    <ResultList
      q={q}
      path={sparkSearchPath(q, kinds)}
      queryKey={queryKeys.feed({ q, kinds })}
      initial={initial}
      noun={["spark", "sparks"]}
      hint={kinds.length ? "Try all kinds, or a shorter word." : "Try a shorter word, or someone’s name."}
      loading={<HitsSkeleton />}
    >
      {(sparks) => (
        <ul className={hitsStyle}>
          {sparks.map((spark, index) => (
            <li key={spark.id} className="min-w-0">
              <SparkHit spark={spark} q={q} eager={index < 3} />
            </li>
          ))}
        </ul>
      )}
    </ResultList>
  );
}

const hitsStyle = "grid gap-5.5 px-gutter pt-3.5 md:px-0 wide:grid-cols-3 wide:gap-x-6 wide:gap-y-10 wide:pt-5";
const hitStyle = "flex items-start gap-3.5 rounded-word wide:grid wide:gap-3";
const thingStyle = "w-28 shrink-0 wide:w-auto";

/** A spark that was found: the thing, whose it is, and the words that matched. */
function SparkHit({ spark, q, eager }: { spark: Post; q: string; eager: boolean }) {
  return (
    <SparkLink post={spark} className={hitStyle}>
      <span aria-hidden data-thing={spark.id} className={`block ${thingStyle}`}>
        <SparkObject spark={spark} size="found" eager={eager} />
      </span>
      <span className="min-w-0 flex-1 pt-1 wide:pt-0">
        <span className="block truncate text-name/[1.25] font-bold">
          <Marked text={spark.author.displayName} />
        </span>{" "}
        <span className="block text-small/[1.35] text-soft">
          {kindInfo(spark.kind).label}, <LocalTime at={spark.createdAt} format="spoken" />
        </span>{" "}
        <span className="mt-1.5 line-clamp-3 text-body/[1.38] text-pretty">
          <Marked text={foundWords(spark, q)} />
        </span>
      </span>
    </SparkLink>
  );
}

function HitsSkeleton() {
  return (
    <div aria-hidden className={`${hitsStyle} animate-appear`}>
      {[0, 1, 2].map((index) => (
        <div key={index} className={hitStyle}>
          <div className={thingStyle}>
            <Skeleton className="wide:aspect-4/3.2 aspect-square rounded-[17px] wide:rounded-ground" />
          </div>
          <div className="grid flex-1 gap-2 pt-1.5 wide:pt-0.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3 w-36" />
            <Skeleton className="mt-1.5 h-4 w-11/12" />
          </div>
        </div>
      ))}
    </div>
  );
}
