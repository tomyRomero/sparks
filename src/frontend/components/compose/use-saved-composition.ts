"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { forgetDraft, hasContent, loadDraft, onDraftGone, saveDraft } from "@/lib/compose-draft";
import { blank, compose, type Composition, fromDraft, toDraft } from "@/lib/composition";

const SAVE_AFTER_MS = 500;

function keep(viewerId: number, composition: Composition) {
  const draft = toDraft(composition);
  if (hasContent(draft)) saveDraft(viewerId, { ...draft, savedAt: Date.now() });
  else forgetDraft(viewerId);
}

/** Saves the draft as typing pauses, and once more as the composer or the page goes. */
export function useSavedComposition(viewerId: number) {
  const [composition, dispatch] = useReducer(compose, null, () => {
    const saved = loadDraft(viewerId);
    return saved ? fromDraft(saved) : blank;
  });
  /** Null once it's posted or they've signed out, here or in another tab. */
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
