"use client";

import { useId, useRef } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import type { CurrentUser } from "@/lib/api/types";
import { limits } from "@/lib/limits";
import { useOpenField } from "@/lib/use-open-field";

type PromptFieldProps = {
  viewer: CurrentUser;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  /** What stands at its end. */
  children?: React.ReactNode;
};

/** One line for the AI: the idea for a spark, or what its picture should show. It has the focus as it appears. */
export function PromptField({ viewer, label, value, onChange, onEnter, children }: PromptFieldProps) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  useOpenField(field);
  return (
    <div className="flex items-start gap-3 px-gutter pt-2.5 @feed:px-6.5 @feed:pt-1.5">
      <Avatar name={viewer.displayName} src={viewer.avatarUrl} size={46} />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="block text-fine/[1.46] text-soft">
          {label}
        </label>
        <input
          ref={field}
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            onEnter();
          }}
          maxLength={limits.aiPromptMax}
          autoComplete="off"
          enterKeyHint="go"
          data-unsent={value.trim() ? "" : undefined}
          className="h-8.5 w-full bg-transparent text-[21px] font-[520] tracking-[-0.012em] text-ellipsis outline-none"
        />
      </div>
      {children}
    </div>
  );
}

type PaintFieldProps = Pick<PromptFieldProps, "viewer" | "value" | "onChange"> & {
  onPaint: (prompt: string) => void;
  onClose: () => void;
};

/** Asks what the AI should paint, where the idea stood. */
export function PaintField({ onPaint, onClose, ...field }: PaintFieldProps) {
  const paint = () => {
    if (!field.value.trim()) return;
    onClose();
    onPaint(field.value);
  };
  return (
    <PromptField {...field} label="What should it show?" onEnter={paint}>
      <Button type="button" onClick={paint} disabled={!field.value.trim()}>
        Paint it
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Don’t paint one"
        onClick={onClose}
        className="-mr-3 -ml-2.5"
      >
        <CloseIcon />
      </Button>
    </PromptField>
  );
}
