"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CharacterCount } from "@/components/ui/character-count";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Textarea } from "@/components/ui/input";
import { errorMessage } from "@/lib/api/problem";
import { useReturnFocus } from "@/lib/use-return-focus";
import { cn } from "@/lib/utils";

type TextFormProps = {
  /** The field's name for screen readers; the placeholder says it to everyone else. */
  label: string;
  placeholder: string;
  maxLength: number;
  submitLabel: string;
  initialValue?: string;
  focusOnOpen?: boolean;
  /** Saves the text. A thrown error is shown under the field and the text kept. */
  onSubmit: (text: string) => Promise<void>;
  /** Closes the form. What was written is only lost after they say so. */
  onCancel?: () => void;
  className?: string;
};

/** A comment, reply or edit box. Cmd/Ctrl+Enter saves, and Esc closes one that can be closed. */
export function TextForm({
  label,
  placeholder,
  maxLength,
  submitLabel,
  initialValue = "",
  focusOnOpen = false,
  onSubmit,
  onCancel,
  className,
}: TextFormProps) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(initialValue);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [discarding, setDiscarding] = useState(false);
  const returnFocus = useReturnFocus(focusOnOpen);

  useEffect(() => {
    if (!focusOnOpen || !field.current) return;
    field.current.focus();
    field.current.setSelectionRange(field.current.value.length, field.current.value.length);
    return returnFocus;
  }, [focusOnOpen, returnFocus]);

  const trimmed = text.trim();

  function close() {
    if (pending) return;
    if (trimmed && trimmed !== initialValue.trim()) setDiscarding(true);
    else onCancel?.();
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed || pending) return;
    startTransition(async () => {
      try {
        await onSubmit(trimmed);
        setText("");
        setError(undefined);
      } catch (failure) {
        setError(errorMessage(failure));
      }
    });
  }

  return (
    <form onSubmit={submit} className={cn("grid gap-2", className)}>
      <Textarea
        ref={field}
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
          if (event.key === "Escape" && onCancel) close();
        }}
        maxLength={maxLength}
        rows={3}
        className="min-h-20"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <div className="flex items-center gap-2">
        {error && (
          <p id={`${id}-error`} role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <CharacterCount length={text.length} max={maxLength} showFrom={maxLength * 0.9} />
        <div className="ml-auto flex gap-2">
          {onCancel && (
            <Button type="button" variant="ghost" size="sm" onClick={close} disabled={pending}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm" disabled={!trimmed || pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
        </div>
      </div>
      {onCancel && (
        <ConfirmDialog
          open={discarding}
          onOpenChange={setDiscarding}
          title="Discard what you wrote?"
          description="It hasn't been saved, and this can't be undone."
          confirmLabel="Discard"
          cancelLabel="Keep writing"
          onConfirm={onCancel}
        />
      )}
    </form>
  );
}
