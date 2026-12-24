"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useState } from "react";
import { useReturnFocus } from "@/lib/use-return-focus";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { veilStyle, windowStyle, windowTitleStyle } from "./window";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  harmless?: boolean;
  /** A field to fill in first. */
  children?: React.ReactNode;
  /** Does the thing. The dialog stays open and busy until it settles, then closes unless the answer is false. */
  onConfirm: (form: FormData) => Promise<boolean | void> | void;
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  harmless = false,
  children,
  onConfirm,
}: ConfirmDialogProps) {
  const returnFocus = useReturnFocus(open);
  const [pending, setPending] = useState(false);

  async function confirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // React would pass it on to the form this was opened from.
    event.stopPropagation();
    let stay = false;
    setPending(true);
    try {
      stay = (await onConfirm(new FormData(event.currentTarget))) === false;
    } finally {
      setPending(false);
      if (!stay) onOpenChange(false);
    }
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={veilStyle} />
        <AlertDialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
          className={cn(windowStyle, "px-gutter pt-6 pb-8 md:p-7")}
        >
          <AlertDialog.Title className={windowTitleStyle}>{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-base text-balance text-soft">
            {description}
          </AlertDialog.Description>
          <form onSubmit={confirm} noValidate>
            {children}
            <div className="mt-6 flex gap-2.5">
              <AlertDialog.Cancel asChild>
                <Button variant="secondary" size="lg" className="flex-1 px-3" disabled={pending}>
                  {cancelLabel}
                </Button>
              </AlertDialog.Cancel>
              {/* Not AlertDialog.Action, which would close before the work is done. */}
              <Button
                type="submit"
                variant={harmless ? "primary" : "danger"}
                size="lg"
                className="flex-1 px-3"
                disabled={pending}
                aria-busy={pending}
              >
                {pending ? "Working…" : confirmLabel}
              </Button>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
