import { useSyncExternalStore } from "react";
import type { Comment } from "@/lib/api/types";

const onSpark = (postId: number) => `spark ${postId}: `;

export const places = {
  comment: (postId: number) => `${onSpark(postId)}comment`,
  sparkEdit: (postId: number) => `${onSpark(postId)}edit`,
  reply: ({ id, postId }: Comment) => `${onSpark(postId)}reply to ${id}`,
  commentEdit: ({ id, postId }: Comment) => `${onSpark(postId)}edit of ${id}`,
  name: "your name",
  bio: "your bio",
};

const written = new Map<string, string>();
let writer: number | undefined;
const watchers = new Set<() => void>();

function watch(tell: () => void) {
  watchers.add(tell);
  return () => watchers.delete(tell);
}

export const hasUnsentWords = () => written.size > 0;

export const isWritten = (place: string) => written.has(place);

export const wordsAt = (place: string, saved = "") => written.get(place) ?? saved;

export function changeWords(place: string, words: string, saved = "") {
  if (words === saved) written.delete(place);
  else written.set(place, words);
  watchers.forEach((tell) => tell());
}

/** The words outlive the field until they're sent, given up, or the tab closes or reloads. */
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

export function forgetWordsOn(postId: number) {
  forgetWhere((place) => place.startsWith(onSpark(postId)));
}

/** Words stay for their writer to come back to, never for the next member in this tab. */
export function keepWordsOf(memberId: number) {
  if (writer !== memberId) forgetAllWords();
  writer = memberId;
}

export function forgetAllWords() {
  forgetWhere(() => true);
}

function forgetWhere(matches: (place: string) => boolean) {
  for (const place of written.keys()) if (matches(place)) written.delete(place);
  watchers.forEach((tell) => tell());
}
