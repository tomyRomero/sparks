"use client";

import { useState } from "react";
import { splitSpark } from "@/lib/spark-text";
import type { Spark } from "./spark";
import { type ObjectSize, SparkObject } from "./spark-object";

type TurningJokeProps = Omit<React.ComponentProps<"button">, "type" | "onClick" | "children"> & {
  spark: Spark;
  size: Extract<ObjectSize, "open" | "hung">;
  eager?: boolean;
};

/** A joke that turns over each time it's pressed, and says its answer to a screen reader. */
export function TurningJoke({ spark, size, eager, ...props }: TurningJokeProps) {
  const [turned, setTurned] = useState(false);
  const { punchline } = splitSpark(spark.kind, spark.body);
  return (
    <>
      <button type="button" onClick={() => setTurned(!turned)} {...props}>
        <SparkObject
          spark={spark}
          size={size}
          turned={turned}
          eager={eager}
          className={size === "open" ? "size-full" : undefined}
        />
      </button>
      <span role="status" className="sr-only">
        {turned && punchline}
      </span>
    </>
  );
}
