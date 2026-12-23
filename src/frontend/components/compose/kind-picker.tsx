"use client";

import { useEffect, useRef } from "react";
import { KindSign } from "@/components/objects/kind-sign";
import type { SparkKind } from "@/lib/api/types";
import { kinds } from "@/lib/kinds";

type KindPickerProps = {
  value: SparkKind;
  onChange: (kind: SparkKind) => void;
};

/** One of the ten kinds, each drawn as its thing. On a phone they slide past, the chosen one in view. */
export function KindPicker({ value, onChange }: KindPickerProps) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chosen = row.current?.querySelector<HTMLElement>("label:has(:checked)");
    if (!row.current || !chosen) return;
    const { scrollLeft, clientWidth } = row.current;
    const { offsetLeft, offsetWidth } = chosen;
    const inView = offsetLeft >= scrollLeft && offsetLeft + offsetWidth <= scrollLeft + clientWidth;
    if (!inView) row.current.scrollLeft = offsetLeft - (clientWidth - offsetWidth) / 2;
  }, [value]);

  return (
    <fieldset className="min-w-0 shrink-0">
      <legend className="sr-only">Kind</legend>
      <div
        ref={row}
        className="relative flex slide px-2.5 pt-4 pb-2 @feed:grid @feed:grid-cols-5 @feed:gap-y-1 @feed:px-5 @feed:pt-5.5 @feed:pb-0"
      >
        {kinds.map(({ kind, label }) => (
          <label
            key={kind}
            className="grid w-17 shrink-0 justify-items-center gap-2 rounded-2xl py-2 text-[13.5px]/[1.46] font-medium text-soft has-checked:font-heavy has-checked:text-blue has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-blue @feed:w-auto"
          >
            <input
              type="radio"
              name="kind"
              value={kind}
              checked={value === kind}
              onChange={() => onChange(kind)}
              className="sr-only"
            />
            <KindSign kind={kind} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
