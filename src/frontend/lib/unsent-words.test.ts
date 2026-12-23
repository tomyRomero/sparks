import { beforeEach, expect, it } from "vitest";
import { sampleComment } from "@/lib/testing/samples";
import { changeWords, forgetAllWords, forgetWordsOn, isWritten, places, wordsAt } from "./unsent-words";

beforeEach(forgetAllWords);

it("keeps an edit only while it differs from what's saved", () => {
  const place = places.sparkEdit(7);
  changeWords(place, "", "The tide keeps its own diary.");
  expect(wordsAt(place, "The tide keeps its own diary.")).toBe("");
  changeWords(place, "The tide keeps its own diary.", "The tide keeps its own diary.");
  expect(isWritten(place)).toBe(false);
});

it("forgets all that was written on a spark, and nothing on another", () => {
  const onIt = [
    places.comment(7),
    places.sparkEdit(7),
    places.reply(sampleComment()),
    places.commentEdit(sampleComment()),
  ];
  const elsewhere = [places.comment(70), places.reply(sampleComment({ postId: 8 }))];
  for (const place of [...onIt, ...elsewhere]) changeWords(place, "Half a thought");
  forgetWordsOn(7);
  expect(onIt.some(isWritten)).toBe(false);
  expect(elsewhere.every(isWritten)).toBe(true);
});
