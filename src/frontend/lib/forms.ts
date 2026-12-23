"use client";

import { useEffect, useState } from "react";
import { useUnsentWords } from "@/lib/unsent-words";

export type FieldState = ReturnType<typeof useField>;

type Check = (value: string) => string | undefined;

/** A field's value and problem. The problem shows after blur or submit, then updates live. */
export function useField(initial: string, check: Check) {
  return useChecked(useState(initial), check);
}

/** A field whose words outlive it (`places` in unsent-words.ts), so whoever leaves by Back finds them there again. */
export function useLastingField(place: string, saved: string, check: Check) {
  return useChecked(useUnsentWords(place, saved), check);
}

function useChecked([value, setValue]: readonly [string, (value: string) => void], check: Check) {
  const [touched, setTouched] = useState(false);
  const problem = check(value);
  return {
    value,
    problem,
    error: touched ? problem : undefined,
    touch: () => setTouched(true),
    props: {
      value,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(event.target.value),
      onBlur: () => setTouched(true),
    },
  };
}

/** A field of a form by its id. `extraProblem` is what the field can't check itself, like a taken username. */
export type FormField = [id: string, field: FieldState, extraProblem?: string];

/** Touches every field and, if any has a problem, cancels the submit and focuses the first one. */
export function stopIfInvalid(event: React.FormEvent<HTMLFormElement>, fields: FormField[]) {
  for (const [, field] of fields) field.touch();
  const first = fields.find(([, field, extraProblem]) => field.problem ?? extraProblem);
  if (!first) return;
  event.preventDefault();
  // After the re-render, so the field's message is there to be read with it.
  requestAnimationFrame(() => document.getElementById(first[0])?.focus());
}

/** Brings them to the field an answer from the API turned down, so what's wrong is read with it. */
export function useRefusedFocus(answer: object, fieldId: string | undefined) {
  useEffect(() => {
    if (fieldId) document.getElementById(fieldId)?.focus();
  }, [answer, fieldId]);
}

/** The value once it has stopped changing for `delayMs`: for lookups as someone types. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
