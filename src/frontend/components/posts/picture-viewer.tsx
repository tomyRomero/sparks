"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import Image from "next/image";
import { CloseIcon } from "@/components/ui/icons";
import { useReturnFocus } from "@/lib/use-return-focus";

type PictureViewerProps = {
  src: string;
  description: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/** The whole picture, since a spark crops it to the shape of its kind. */
export function PictureViewer({ src, description, open, onOpenChange }: PictureViewerProps) {
  const returnFocus = useReturnFocus(open);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onClick={() => onOpenChange(false)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
          className="fixed inset-0 z-50 animate-fade cursor-zoom-out bg-(--surround) outline-none md:p-8"
        >
          <DialogPrimitive.Title className="sr-only">The whole picture</DialogPrimitive.Title>
          <div className="relative size-full">
            <Image src={src} alt={description ?? ""} fill sizes="100vw" className="object-contain" />
          </div>
          <DialogPrimitive.Close
            aria-label="Close"
            className="absolute top-2 right-2 grid size-control place-items-center rounded-full bg-black/45 text-white md:top-5 md:right-5"
          >
            <CloseIcon />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
