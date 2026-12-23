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
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Nothing is lost by it. */
  harmless?: boolean;
  /** Does the thing. The dialog stays open and busy until it settles, then closes. */
  onConfirm: () => Promise<void> | void;
};

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  harmless = false,
  onConfirm,
}: ConfirmDialogProps) {
  const returnFocus = useReturnFocus(open);
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await onConfirm();
    } finally {
      setPending(false);
      onOpenChange(false);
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
          <div className="mt-6 flex gap-2.5">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary" size="lg" className="flex-1 px-3" disabled={pending}>
                {cancelLabel}
              </Button>
            </AlertDialog.Cancel>
            {/* Not AlertDialog.Action, which would close before the work is done. */}
            <Button
              variant={harmless ? "primary" : "danger"}
              size="lg"
              className="flex-1 px-3"
              onClick={confirm}
              disabled={pending}
            >
              {pending ? "Working…" : confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
