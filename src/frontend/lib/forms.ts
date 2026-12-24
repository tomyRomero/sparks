"use client";

import { useEffect, useState } from "react";
import { useUnsentWords } from "@/lib/unsent-words";

export type FieldState = ReturnType<typeof useField>;

type Check = (value: string) => string | undefined;

/** A field's value and problem. The problem shows after blur or submit, then updates live. */
export function useField(initial: string, check: Check) {
  return useChecked(useState(initial), check);
}

/** A field whose words outlive it (see unsent-words.ts). */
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
    clear() {
      setValue("");
      setTouched(false);
    },
    props: {
      value,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(event.target.value),
      onBlur: () => setTouched(true),
    },
  };
}

/** `extraProblem` is what the field can't check itself, like a taken username. */
export type FormField = [id: string, field: FieldState, extraProblem?: string];

/** Also focuses the first field with a problem. */
export function stopIfInvalid(event: React.FormEvent<HTMLFormElement>, fields: FormField[]) {
  for (const [, field] of fields) field.touch();
  const first = fields.find(([, field, extraProblem]) => field.problem ?? extraProblem);
  if (!first) return;
  event.preventDefault();
  // After the re-render, when the field's message is there to be read with it.
  requestAnimationFrame(() => document.getElementById(first[0])?.focus());
}

/** Focuses the field the API turned down, to have its message read out. */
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
