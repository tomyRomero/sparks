"use client";

import { useState } from "react";
import { limits } from "@/lib/limits";
import { cn } from "@/lib/utils";
import { passwordChecks } from "@/lib/validation";
import { CheckIcon, WarningIcon } from "./icons";
import { Input } from "./input";

export function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={cn("pr-20", className)} />
      <button
        type="button"
        onClick={() => setShown((value) => !value)}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 rounded-full pr-4.5 pl-2 text-control text-soft hover:text-ink"
      >
        {shown ? "Hide" : "Show"}
        <span className="sr-only"> password</span>
      </button>
    </div>
  );
}

/** The byte limit only shows once broken; it takes 73 ASCII characters. */
export function PasswordRules({ id, value }: { id: string; value: string }) {
  const { longEnough, shortEnough } = passwordChecks(value);
  return (
    <ul id={id} className="grid gap-1 text-[15px]/[1.4]">
      <li className={cn("flex items-start gap-1.75", !longEnough && "text-soft")}>
        {longEnough && <CheckIcon className="mt-px size-[19px] text-here" />}
        At least {limits.passwordMin} characters
        {longEnough && <span className="sr-only"> (done)</span>}
      </li>
      {!shortEnough && (
        <li className="flex items-start gap-1.75 text-like">
          <WarningIcon className="mt-px size-[19px]" />
          Too long: up to {limits.passwordMaxBytes} letters and digits, or fewer with accents or emoji
        </li>
      )}
    </ul>
  );
}
