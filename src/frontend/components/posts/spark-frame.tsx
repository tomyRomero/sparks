import { OfflineStrip } from "@/components/shell/offline-strip";
import { PageHeader } from "@/components/shell/page-header";
import { cn } from "@/lib/utils";
import { openSparkFrame } from "./open-spark";

type SparkFrameProps = {
  /** Only as tall as its words, for a spark with no thing to stand them beside. */
  plain?: boolean;
  children: React.ReactNode;
};

/** Where an open spark stands on its own page. A phone has no other head than the spark's. */
export function SparkFrame({ plain = false, children }: SparkFrameProps) {
  return (
    <>
      <div className="max-wide:hidden">
        <PageHeader title="Spark" back="/" />
      </div>
      <h1 className="sr-only wide:hidden">Spark</h1>
      <OfflineStrip className="wide:hidden" />
      <div
        style={{ "--tall": "min(790px, 100dvh - 142px)" } as React.CSSProperties}
        className={cn(
          openSparkFrame,
          "min-h-dvh [--round:0] [--side:1rem] md:[--round:var(--radius-ground)] md:[--side:0px] wide:min-h-0",
          plain ? "wide:max-w-160" : "wide:h-(--tall) wide:[--side:1.625rem]",
        )}
      >
        {children}
      </div>
    </>
  );
}
