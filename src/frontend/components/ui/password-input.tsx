"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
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
