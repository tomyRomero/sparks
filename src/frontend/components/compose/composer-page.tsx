"use client";

import { useRef } from "react";
import { useDiscard } from "@/components/ui/discard";
import type { CurrentUser } from "@/lib/api/types";
import { useDraftKept } from "@/lib/compose-draft";
import { hasUnsent } from "@/lib/show-error";
import { useGoBack } from "@/lib/use-go-back";
import { useHydrated } from "@/lib/use-hydrated";
import { Composer } from "./composer";
import { composerHeading } from "./composer-frame";
import { ComposerSkeleton } from "./composer-skeleton";
import { useComposeWindow } from "./use-compose-window";

/** Waits until the browser can say whether a draft was saved. An empty composer could replace it. */
export function ComposerPage({ viewer }: { viewer: CurrentUser }) {
  return useHydrated() ? <ReadyComposer viewer={viewer} /> : <ComposerSkeleton />;
}

function ReadyComposer({ viewer }: { viewer: CurrentUser }) {
  const compose = useComposeWindow()!;
  const { leave, question } = useDiscard(useGoBack("/"), useDraftKept());
  const page = useRef<HTMLDivElement>(null);
  return (
    <div ref={page} className="flex flex-1 flex-col">
      <Composer
        viewer={viewer}
        heading={<h1 className={composerHeading}>New spark</h1>}
        onCancel={() => leave(page.current !== null && hasUnsent(page.current))}
        onPosted={compose.showPosted}
      />
      {question}
    </div>
  );
}
