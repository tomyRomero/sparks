"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

/** For when the frame itself can't load, so there's no navigation to show it in. */
export default function SiteError({ retry }: ErrorPageProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <LoadError title="Sparks didn’t load." retry={retry} />
    </main>
  );
}
