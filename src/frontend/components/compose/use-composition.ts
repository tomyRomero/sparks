"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { forgetDraft, hasContent, loadDraft, onDraftGone, saveDraft } from "@/lib/compose-draft";
import { blank, compose, type Composition, fromDraft, toDraft } from "@/lib/composition";

/** How long typing pauses before it's saved. */
const SAVE_AFTER_MS = 500;

function keep(viewerId: number, composition: Composition) {
  const draft = toDraft(composition);
  if (hasContent(draft)) saveDraft(viewerId, { ...draft, savedAt: Date.now() });
  else forgetDraft(viewerId);
}

/**
 * A spark being written, kept in this browser however the writer leaves: as
 * typing pauses, and once more as the composer or the page goes.
 */
export function useComposition(viewerId: number) {
  const [composition, dispatch] = useReducer(compose, null, () => {
    const saved = loadDraft(viewerId);
    return saved ? fromDraft(saved) : blank;
  });
  /** Null once it's posted, here or in another tab, or they've signed out there: it's no longer a draft. */
  const latest = useRef<Composition | null>(composition);

  const keepLatest = useCallback(() => {
    if (latest.current) keep(viewerId, latest.current);
  }, [viewerId]);

  useEffect(() => {
    if (latest.current === null) return;
    latest.current = composition;
    const timer = window.setTimeout(keepLatest, SAVE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [composition, keepLatest]);

  useEffect(() => {
    window.addEventListener("pagehide", keepLatest);
    return () => {
      window.removeEventListener("pagehide", keepLatest);
      keepLatest();
    };
  }, [keepLatest]);

  useEffect(() => onDraftGone(viewerId, () => (latest.current = null)), [viewerId]);

  const forget = useCallback(() => {
    latest.current = null;
    forgetDraft(viewerId);
  }, [viewerId]);

  return { composition, dispatch, forget };
}
