import { useSyncExternalStore } from "react";
import type { SparkKind, UploadedImage } from "@/lib/api/types";
import { forgetKept, keptUnder, onKeptElsewhere } from "@/lib/kept";
import { isKind } from "@/lib/kinds";
import { limits } from "@/lib/limits";

/** A spark being written, as it's kept. */
export type WrittenDraft = {
  withAi: boolean;
  kind: SparkKind;
  /** What the AI is asked to make something of. */
  idea: string;
  /** The idea the body was drafted from, if the AI wrote it. */
  draftedFrom: string | null;
  body: string;
  imagePrompt: string;
  image: DraftImage | null;
};

/** What the composer keeps in this browser between visits, per member. */
export type ComposeDraft = WrittenDraft & {
  /** What a draft, or starting over, took the place of. */
  setAside: WrittenDraft | null;
  savedAt: number;
};

export type DraftImage = UploadedImage & { uploadedAt: number };

const PREFIX = "sparks:draft:";

/**
 * How long a draft keeps its picture. Uploads nothing uses are swept after a
 * day (StorageOptions.KeepUnusedFor); past this, the picture may be gone.
 */
export const DRAFT_IMAGE_KEEP_MS = 20 * 60 * 60 * 1000;

export function hasContent({
  idea,
  body,
  image,
  setAside,
}: Pick<ComposeDraft, "idea" | "body" | "image" | "setAside">): boolean {
  return idea.trim() !== "" || body.trim() !== "" || image !== null || setAside !== null;
}

/** A stored draft, or null when there's none or it doesn't read as one. */
export function parseDraft(raw: string | null, now: number): ComposeDraft | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const written = readWritten(value, now);
  if (!written || !isRecord(value) || typeof value.savedAt !== "number") return null;
  return { ...written, setAside: readWritten(value.setAside, now), savedAt: value.savedAt };
}

function readWritten(value: unknown, now: number): WrittenDraft | null {
  if (!isRecord(value) || !isKind(value.kind) || typeof value.body !== "string") return null;

  const { image } = value;
  const freshImage =
    isRecord(image) &&
    typeof image.key === "string" &&
    typeof image.url === "string" &&
    typeof image.uploadedAt === "number" &&
    now - image.uploadedAt < DRAFT_IMAGE_KEEP_MS;
  // The AI doesn't write plain sparks, so that pair can't come back as AI.
  const withAi = value.withAi === true && value.kind !== "regular";
  return {
    withAi,
    kind: value.kind,
    idea: text(value.idea, limits.aiPromptMax),
    draftedFrom: typeof value.draftedFrom === "string" ? value.draftedFrom : null,
    body: value.body.slice(0, limits.postBodyMax),
    imagePrompt: text(value.imagePrompt, limits.aiPromptMax),
    image: freshImage
      ? { key: image.key as string, url: image.url as string, uploadedAt: image.uploadedAt as number }
      : null,
  };
}

export function loadDraft(viewerId: number): ComposeDraft | null {
  try {
    return parseDraft(window.localStorage.getItem(PREFIX + viewerId), Date.now());
  } catch {
    return null;
  }
}

/** Whether the draft was kept last time; null before there's one. Storage can be full or blocked. */
let kept: boolean | null = null;
const watchers = new Set<() => void>();

function setKept(next: boolean | null) {
  kept = next;
  watchers.forEach((tell) => tell());
}

function watch(tell: () => void) {
  watchers.add(tell);
  return () => watchers.delete(tell);
}

/** Whether what's being written is safe in this browser. */
export function useDraftKept(): boolean {
  return useSyncExternalStore(
    watch,
    () => (kept ??= canKeep()),
    () => true,
  );
}

function canKeep(): boolean {
  const canStore = store("sparks:check", "");
  forgetKept("sparks:check");
  return canStore;
}

function store(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function saveDraft(viewerId: number, draft: ComposeDraft) {
  setKept(store(PREFIX + viewerId, JSON.stringify(draft)));
}

export function forgetDraft(viewerId: number) {
  forgetKept(PREFIX + viewerId);
  setKept(null);
}

/** Calls back when another tab posts the draft, or signs out. Returns how to stop. */
export function onDraftGone(viewerId: number, tell: () => void): () => void {
  return onKeptElsewhere((key, value) => {
    if (key === PREFIX + viewerId && value === null) tell();
  });
}

export const hasDrafts = () => keptUnder(PREFIX).length > 0;

/** Every member's draft in this browser, for signing out. */
export function forgetAllDrafts() {
  keptUnder(PREFIX).forEach(forgetKept);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}
