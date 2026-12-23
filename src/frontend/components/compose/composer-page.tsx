"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useDiscard } from "@/components/ui/discard";
import type { CurrentUser } from "@/lib/api/types";
import { canKeepDrafts } from "@/lib/compose-draft";
import { hasUnsent } from "@/lib/show-error";
import { useHydrated } from "@/lib/use-hydrated";
import { Composer } from "./composer";
import { composerHeading } from "./composer-frame";
import { ComposerSkeleton } from "./composer-skeleton";
import { useCompose } from "./use-compose";

/**
 * The composer on a page of its own, for a reload or a shared address. It
 * starts once the browser can say whether a draft was saved, so one brought
 * back never replaces a form the writer has already begun.
 */
export function ComposerPage({ viewer }: { viewer: CurrentUser }) {
  return useHydrated() ? <ReadyComposer viewer={viewer} /> : <ComposerSkeleton />;
}

function ReadyComposer({ viewer }: { viewer: CurrentUser }) {
  const router = useRouter();
  const compose = useCompose()!;
  const [kept] = useState(canKeepDrafts);
  const { leave, question } = useDiscard(() => (window.history.length > 1 ? router.back() : router.push("/")), kept);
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
