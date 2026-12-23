"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useReturnFocus } from "@/lib/use-return-focus";
import { cn } from "@/lib/utils";
import { CloseIcon } from "./icons";
import { veilStyle, windowStyle, windowTitleStyle } from "./window";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What a screen reader calls it, when the title on screen is shorter: "Share this spark". */
  name?: string;
  /** One line under the title; also what a screen reader hears after it. */
  description?: string;
  children: React.ReactNode;
  className?: string;
};

export function Dialog({ open, onOpenChange, title, name, description, children, className }: DialogProps) {
  const returnFocus = useReturnFocus(open);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={veilStyle} />
        <DialogPrimitive.Content
          // Without a description, Radix would warn; the title alone names it.
          {...(!description && { "aria-describedby": undefined })}
          // These open from state, not a Radix trigger, and Radix only knows the way back to a trigger.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
          className={cn(windowStyle, className)}
        >
          <header className="flex items-start gap-3 px-gutter pt-6 pb-2 md:px-7 md:pt-7">
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className={windowTitleStyle} aria-label={name}>
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-2 text-[16px]/[1.46] text-pretty text-soft">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="-mt-2.5 -mr-2.5 grid size-control shrink-0 place-items-center rounded-full"
            >
              <CloseIcon />
            </DialogPrimitive.Close>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-gutter pb-8 md:px-7 md:pb-7">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
