"use client";

import { useId, useRef, useState, useTransition } from "react";
import { errorMessage } from "@/lib/api/problem";
import { forgetWords, useUnsentWords, wordsAt } from "@/lib/unsent-words";
import { useOpenField } from "@/lib/use-open-field";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CharacterCount } from "./character-count";
import { useDiscard } from "./discard";

type EditFormProps = {
  /** Where the changed words are kept until they're saved. */
  place: string;
  /** The field's name for a screen reader: "Edit your comment". */
  label: string;
  /** The words as they are now. */
  words: string;
  maxLength: number;
  /** Saves them. A thrown error is shown under the field and the words kept. */
  onSave: (words: string) => Promise<void>;
  /** Once they're saved, or given up. */
  onClose: () => void;
  className?: string;
};

/** Changes words in the place they stand. Cmd/Ctrl+Enter saves, Esc closes, and lost changes are asked about first. */
export function EditForm({ place, label, words, maxLength, onSave, onClose, className }: EditFormProps) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useUnsentWords(place, words);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();
  const close = () => {
    forgetWords(place);
    onClose();
  };
  const { leave, question } = useDiscard(close);
  useOpenField(field);

  const trimmed = text.trim();
  const changed = trimmed !== words.trim();
  const cancel = () => !saving && leave(changed && trimmed !== "");

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!trimmed || saving) return;
    startSaving(async () => {
      try {
        await onSave(trimmed);
      } catch (failure) {
        setError(errorMessage(failure));
        return;
      }
      // What was typed meanwhile is still to be saved.
      if (wordsAt(place, words) === text) close();
    });
  }

  return (
    <form onSubmit={save} className={cn("grid gap-2.5", className)}>
      <textarea
        ref={field}
        data-closes
        data-unsent={changed || undefined}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && `${id}-error`}
        rows={2}
        maxLength={maxLength}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") cancel();
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        className="field-sizing-content w-full resize-none scroll-mb-36 rounded-bubble bg-wall px-4 py-2.5 text-base/[1.36] shadow-[inset_0_0_0_2.5px_var(--blue)] outline-none aria-invalid:shadow-[inset_0_0_0_2px_var(--like)]"
      />
      <div className="flex items-center gap-4.5">
        {error && (
          <p id={`${id}-error`} role="alert" className="text-small text-like">
            {error}
          </p>
        )}
        <CharacterCount length={text.length} max={maxLength} />
        <Button variant="ghost" className="ml-auto px-0" onClick={cancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={!trimmed || saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
      {question}
    </form>
  );
}
