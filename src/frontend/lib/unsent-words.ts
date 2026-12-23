import { useSyncExternalStore } from "react";
import type { Comment } from "@/lib/api/types";

const onSpark = (postId: number) => `spark ${postId}: `;

/** Where words can be on their way to. */
export const places = {
  comment: (postId: number) => `${onSpark(postId)}comment`,
  sparkEdit: (postId: number) => `${onSpark(postId)}edit`,
  reply: ({ id, postId }: Comment) => `${onSpark(postId)}reply to ${id}`,
  commentEdit: ({ id, postId }: Comment) => `${onSpark(postId)}edit of ${id}`,
  name: "your name",
  bio: "your bio",
};

/** What's written in each place and not sent or saved. */
const written = new Map<string, string>();
const watchers = new Set<() => void>();

function watch(tell: () => void) {
  watchers.add(tell);
  return () => watchers.delete(tell);
}

export const hasUnsentWords = () => written.size > 0;

export const isWritten = (place: string) => written.has(place);

/** What stands in a place now, or what's saved there when nothing else was written. */
export const wordsAt = (place: string, saved = "") => written.get(place) ?? saved;

export function changeWords(place: string, words: string, saved = "") {
  if (words === saved) written.delete(place);
  else written.set(place, words);
  watchers.forEach((tell) => tell());
}

/**
 * The words in a field, which outlive it: whoever leaves by Back or a link
 * finds them there again. They last until they're sent, given up, or the tab
 * is closed or reloaded.
 */
export function useUnsentWords(place: string, saved = "") {
  const words = useSyncExternalStore(
    watch,
    () => wordsAt(place, saved),
    () => saved,
  );
  return [words, (next: string) => changeWords(place, next, saved)] as const;
}

export function forgetWords(place: string) {
  forgetWhere((other) => other === place);
}

/** Everything being written on a spark: a comment, a reply, an edit. */
export function forgetWordsOn(postId: number) {
  forgetWhere((place) => place.startsWith(onSpark(postId)));
}

/** For signing out. */
export function forgetAllWords() {
  forgetWhere(() => true);
}

function forgetWhere(matches: (place: string) => boolean) {
  for (const place of written.keys()) if (matches(place)) written.delete(place);
  watchers.forEach((tell) => tell());
}
