"use client";

import { useId, useRef, useState, useTransition } from "react";
import { errorMessage } from "@/lib/api/problem";
import { joinTitle, splitTitle } from "@/lib/spark-text";
import { forgetWords, useUnsentWords, wordsAt } from "@/lib/unsent-words";
import { useOpenField } from "@/lib/use-open-field";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CharacterCount } from "./character-count";
import { useDiscard } from "./discard";

type EditFormProps = {
  /** Where unsaved words are kept (`places`). */
  place: string;
  label: string;
  words: string;
  /** The words start with a title, which gets its own field. */
  titled?: boolean;
  maxLength: number;
  /** If it throws, the error shows under the field and the words stay. */
  onSave: (words: string) => Promise<void>;
  onClose: () => void;
  className?: string;
};

const fieldStyle = "w-full rounded-bubble bg-wall px-4 text-base/[1.36] outline-none field-line";

/** Cmd/Ctrl+Enter saves. Esc closes, and asks first when changes would be lost. */
export function EditForm({
  place,
  label,
  words,
  titled = false,
  maxLength,
  onSave,
  onClose,
  className,
}: EditFormProps) {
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

  const { title, rest } = titled ? splitTitle(text) : { title: "", rest: text };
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
      // Keeps what was typed while it was saving.
      if (wordsAt(place, words) === text) close();
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") cancel();
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    if (event.metaKey || event.ctrlKey) {
      event.preventDefault();
      event.currentTarget.closest("form")?.requestSubmit();
    } else if (event.currentTarget !== field.current) {
      event.preventDefault();
      field.current?.focus();
    }
  }

  return (
    <form onSubmit={save} aria-busy={saving} className={cn("grid gap-2.5", className)}>
      {titled && (
        <input
          aria-label="Title"
          placeholder="Title"
          autoComplete="off"
          maxLength={maxLength - text.length + title.length}
          value={title}
          onChange={(event) => setText(joinTitle(event.target.value, rest))}
          onKeyDown={onKeyDown}
          className={cn(fieldStyle, "h-touch font-bold placeholder:text-soft")}
        />
      )}
      <textarea
        ref={field}
        data-closes
        data-unsent={changed || undefined}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && `${id}-error`}
        rows={2}
        maxLength={maxLength - text.length + rest.length}
        value={rest}
        onChange={(event) => setText(joinTitle(title, event.target.value))}
        onKeyDown={onKeyDown}
        className={cn(fieldStyle, "field-sizing-content resize-none scroll-mb-36 py-2.5")}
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
        <Button type="submit" disabled={!trimmed || saving} aria-busy={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>
      {question}
    </form>
  );
}
