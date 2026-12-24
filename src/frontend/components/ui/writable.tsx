"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type WritableProps = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  oneLine?: boolean;
  onEnter?: (from: HTMLElement) => void;
  className?: string;
  style?: React.CSSProperties;
};

/** The browser holds the text, which keeps the caret in place. React only writes it when it changes some other way. */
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
