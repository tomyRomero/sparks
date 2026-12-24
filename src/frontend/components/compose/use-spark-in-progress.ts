"use client";

import { asksForIdea, bodyOf } from "@/lib/composition";
import type { SparkKind } from "@/lib/api/types";
import { limits } from "@/lib/limits";
import { useSavedComposition } from "./use-saved-composition";
import { useDrafting } from "./use-drafting";
import { usePicture } from "./use-picture";

export type SparkInProgress = ReturnType<typeof useSparkInProgress>;

export function useSparkInProgress(viewerId: number) {
  const { composition, dispatch, forget } = useSavedComposition(viewerId);
  const { kind, idea, image } = composition;
  const drafting = useDrafting((from, draft) => dispatch({ type: "drafted", from, draft }));
  const picture = usePicture((next) => dispatch({ type: "picture", image: next }));

  const body = bodyOf(composition);
  const writing = drafting.state === "writing";
  return {
    ...composition,
    body,
    byIdea: asksForIdea(composition),
    started: body !== "" || image !== null || picture.busy !== null,
    ready: body !== "" && body.length <= limits.postBodyMax && !writing && picture.busy === null,
    drafting: drafting.state,
    /** Why it can't be drafted, in words. */
    refusal: drafting.refusal,
    writing,
    /** The draft so far, and the whole of it until the next one. */
    written: drafting.written,
    picture,
    forget,
    dispatch,
    think(next: string) {
      // Another idea can be drafted.
      if (drafting.state === "refused") drafting.stop();
      dispatch({ type: "think", idea: next });
    },
    draftIt: () => void drafting.draft(kind, idea),
    stopDrafting: drafting.stop,
    writeYourself() {
      drafting.stop();
      dispatch({ type: "use-ai", withAi: false });
    },
    startOver() {
      drafting.stop();
      picture.stop();
      dispatch({ type: "start-over" });
    },
    bringBack() {
      drafting.stop();
      picture.stop();
      dispatch({ type: "bring-back" });
    },
    pick(next: SparkKind) {
      drafting.stop();
      dispatch({ type: "pick", kind: next });
    },
  };
}
