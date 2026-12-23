"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { errorMessage } from "@/lib/api/problem";
import { useReturnFocus } from "@/lib/use-return-focus";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CharacterCount } from "./character-count";
import { useDiscard } from "./discard";

type EditFormProps = {
  /** The field's name for a screen reader: "Edit your comment". */
  label: string;
  /** The words as they are now. */
  words: string;
  maxLength: number;
  /** Saves them. A thrown error is shown under the field and the words kept. */
  onSave: (words: string) => Promise<void>;
  onCancel: () => void;
  className?: string;
};

/** Changes words in the place they stand. Cmd/Ctrl+Enter saves, Esc closes, and lost changes are asked about first. */
export function EditForm({ label, words, maxLength, onSave, onCancel, className }: EditFormProps) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(words);
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();
  const { leave, question } = useDiscard(onCancel);
  const returnFocus = useReturnFocus(true);

  useEffect(() => {
    field.current?.focus();
    field.current?.setSelectionRange(field.current.value.length, field.current.value.length);
    return returnFocus;
  }, [returnFocus]);

  const trimmed = text.trim();
  const changed = trimmed !== words.trim();
  const close = () => !saving && leave(changed && trimmed !== "");

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (!trimmed || saving) return;
    startSaving(async () => {
      try {
        await onSave(trimmed);
      } catch (failure) {
        setError(errorMessage(failure));
      }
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
          if (event.key === "Escape") close();
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        className="field-sizing-content w-full resize-none scroll-mb-32 rounded-bubble bg-wall px-4 py-2.5 text-base/[1.36] shadow-[inset_0_0_0_2.5px_var(--blue)] outline-none aria-invalid:shadow-[inset_0_0_0_2px_var(--like)]"
      />
      <div className="flex items-center gap-4.5">
        {error && (
          <p id={`${id}-error`} role="alert" className="text-small text-like">
            {error}
          </p>
        )}
        <CharacterCount length={text.length} max={maxLength} showFrom={maxLength * 0.9} />
        <Button variant="ghost" className="ml-auto px-0" onClick={close} disabled={saving}>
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
