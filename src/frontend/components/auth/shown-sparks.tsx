import type { Spark } from "@/components/objects/spark";
import { SparkObject } from "@/components/objects/spark-object";
import { TurningJoke } from "@/components/objects/turning-joke";
import lighthouse from "./last-signal.jpg";

const nova = { displayName: "Nova Reyes" };
const isla = { displayName: "Isla Novak" };

/** From the demo's own members, so nobody's spark stands here without their say. */
const columns: Spark[][] = [
  [
    { kind: "movieScript", body: "Title: The Last Signal", imageUrl: lighthouse.src, author: nova },
    {
      kind: "joke",
      body: "I asked the barista for something strong.\n\nShe handed me the Wi-Fi password.",
      imageUrl: null,
      author: { displayName: "Sofia Ruiz" },
    },
  ],
  [
    {
      kind: "haiku",
      body: "Script pages scattered\nthe lighthouse scene rewritten\nfor the seventh time",
      imageUrl: null,
      author: nova,
    },
    { kind: "bookPlot", body: "Title: The Cartographer’s Daughter", imageUrl: null, author: isla },
  ],
];

/** A wall beside the form on a computer, to show what gets made here. Its picture loads only where it's shown. */
export function ShownSparks() {
  return (
    <aside
      aria-label="Made on Sparks"
      className="sticky top-6 hidden h-[calc(100dvh-3rem)] items-center justify-center gap-12 overflow-hidden rounded-window wall-lit wide:flex"
    >
      {columns.map((sparks, index) => (
        <div key={index} className="grid w-59 shrink-0 gap-14">
          {sparks.map((spark) =>
            spark.kind === "joke" ? (
              <TurningJoke key={spark.kind} spark={spark} size="hung" className="text-left" />
            ) : (
              <div key={spark.kind} aria-hidden>
                <SparkObject spark={spark} size="hung" sizes="236px" />
              </div>
            ),
          )}
        </div>
      ))}
    </aside>
  );
}
