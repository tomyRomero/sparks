"use client";

import { asksForIdea, bodyOf } from "@/lib/composition";
import type { SparkKind } from "@/lib/api/types";
import { limits } from "@/lib/limits";
import { splitSpark } from "@/lib/spark-text";
import { useComposition } from "./use-composition";
import { useDrafting } from "./use-drafting";
import { usePicture } from "./use-picture";
import { usePour } from "./use-pour";

export type SparkInProgress = ReturnType<typeof useComposer>;

/** A spark being made, and everything that can happen to it on the way. */
export function useComposer(viewerId: number) {
  const { composition, dispatch, forget } = useComposition(viewerId);
  const { kind, idea, image } = composition;
  const { poured, pour, stop: stopPouring } = usePour();
  const drafting = useDrafting((from, draft) => {
    dispatch({ type: "drafted", from, draft });
    pour(splitSpark(kind, draft.body).text);
  });
  const picture = usePicture((next) => dispatch({ type: "picture", image: next }));

  const body = bodyOf(composition);
  const writing = drafting.state === "waiting" || poured !== null;
  return {
    ...composition,
    body,
    byIdea: asksForIdea(composition),
    /** There's something to show for it. */
    started: body !== "" || image !== null || picture.busy !== null,
    ready: body !== "" && body.length <= limits.postBodyMax && !writing && picture.busy === null,
    drafting: drafting.state,
    /** A draft is on its way, or still pouring in. */
    writing,
    /** A new draft's text so far, until it's all there. */
    poured,
    picture,
    forget,
    dispatch,
    draftIt: () => void drafting.draft(kind, idea),
    stopDrafting: drafting.stop,
    writeYourself() {
      drafting.stop();
      dispatch({ type: "use-ai", withAi: false });
    },
    startOver() {
      picture.stop();
      dispatch({ type: "start-over" });
    },
    bringBack() {
      picture.stop();
      dispatch({ type: "bring-back" });
    },
    pick(next: SparkKind) {
      drafting.stop();
      stopPouring();
      dispatch({ type: "pick", kind: next });
    },
  };
}
