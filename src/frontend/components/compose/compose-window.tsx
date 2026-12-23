"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSelectedLayoutSegments } from "next/navigation";
import { useRef, useState } from "react";
import { useDiscard } from "@/components/ui/discard";
import { veilStyle } from "@/components/ui/window";
import type { CurrentUser, Post } from "@/lib/api/types";
import { canKeepDrafts } from "@/lib/compose-draft";
import { addressBeneath, BeneathProvider, openOver } from "@/lib/page-address";
import { addCachedPost } from "@/lib/queries/cache";
import { hasUnsent } from "@/lib/show-error";
import { useReturnFocus } from "@/lib/use-return-focus";
import { useTitle } from "@/lib/use-title";
import { Composer } from "./composer";
import { composerHeading } from "./composer-frame";
import { ComposeContext, useCompose } from "./use-compose";

const ADDRESS = "/create";

type ComposeWindowProviderProps = { viewer: CurrentUser; children: React.ReactNode };

/**
 * Opens the composer in a window over the page, which keeps its place. Its
 * address is the composer's own page, so a reload goes on there and Back
 * closes the window.
 */
export function ComposeWindowProvider({ viewer, children }: ComposeWindowProviderProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  // The composer's own page has the same address, but its layout is the one on screen.
  const [group] = useSelectedLayoutSegments();
  const covered = pathname === ADDRESS && group !== "(compose)";
  const [posted, setPosted] = useState<number | null>(null);

  const open = () => {
    if (window.location.pathname !== ADDRESS) openOver(ADDRESS);
  };
  const showPosted = (post: Post) => {
    setPosted(post.id);
    addCachedPost(queryClient, post);
    if (covered && addressBeneath() === "/") window.history.back();
    else router.replace("/");
  };
  return (
    // Until the window is gone it would take the focus back from the new spark.
    <ComposeContext
      value={{ open, showPosted, arriving: pathname === "/" ? posted : null, arrived: () => setPosted(null) }}
    >
      <BeneathProvider covered={covered}>{children}</BeneathProvider>
      {covered && <ComposeWindow viewer={viewer} />}
    </ComposeContext>
  );
}

function ComposeWindow({ viewer }: { viewer: CurrentUser }) {
  const compose = useCompose()!;
  const [kept] = useState(canKeepDrafts);
  const { leave, question } = useDiscard(() => window.history.back(), kept);
  const returnFocus = useReturnFocus(true);
  const frame = useRef<HTMLDivElement>(null);
  const close = () => leave(frame.current !== null && hasUnsent(frame.current));
  useTitle("New spark");

  return (
    <DialogPrimitive.Root open onOpenChange={close}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={veilStyle} />
        <DialogPrimitive.Content
          ref={frame}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            // The idea takes the focus itself; a spark being written has a place for it too.
            if (frame.current?.contains(document.activeElement)) return;
            frame.current?.querySelector<HTMLElement>("[role=textbox]")?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
          onInteractOutside={(event) => {
            if (event.target instanceof Element && event.target.closest("[data-sonner-toaster]"))
              event.preventDefault();
          }}
          className="@container fixed inset-0 z-40 flex animate-fade flex-col overflow-y-auto overscroll-contain bg-wall md:m-auto md:h-[min(664px,100dvh-72px)] md:w-column md:rounded-window md:window md:shadow-window min-[55rem]:w-[min(1180px,100vw-80px)]"
        >
          <Composer
            viewer={viewer}
            heading={<DialogPrimitive.Title className={composerHeading}>New spark</DialogPrimitive.Title>}
            onCancel={close}
            onPosted={compose.showPosted}
          />
          {question}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
