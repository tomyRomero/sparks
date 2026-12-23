"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type WritableProps = {
  value: string;
  onChange: (value: string) => void;
  /** Its name for a screen reader. The caret says it has the focus, as in any line of text. */
  label: string;
  placeholder: string;
  /** It never breaks into lines of its own. */
  oneLine?: boolean;
  /** Enter does this instead of starting a line. */
  onEnter?: (from: HTMLElement) => void;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Words written where they'll stand, in the type they'll have. The browser
 * holds the text, so the caret stays put; React only steps in when the words
 * change some other way.
 */
export function Writable({
  value,
  onChange,
  label,
  placeholder,
  oneLine = false,
  onEnter,
  className,
  style,
}: WritableProps) {
  const field = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = field.current;
    if (element && element.textContent !== value) element.textContent = value;
  }, [value]);

  return (
    <div
      ref={field}
      role="textbox"
      tabIndex={0}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck
      aria-label={label}
      aria-multiline={!oneLine}
      aria-placeholder={placeholder}
      data-placeholder={value ? undefined : placeholder}
      data-unsent={value.trim() ? "" : undefined}
      onInput={(event) => onChange(event.currentTarget.textContent)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return;
        if (!oneLine && !onEnter) return;
        event.preventDefault();
        onEnter?.(event.currentTarget);
      }}
      style={style}
      className={cn(
        "cursor-text whitespace-pre-wrap before:pointer-events-none before:content-[attr(data-placeholder)] focus-visible:outline-none",
        className,
      )}
    />
  );
}
