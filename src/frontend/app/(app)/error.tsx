"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

/** For a section whose own layout failed, such as the inbox beside a conversation. */
export default function SectionError({ retry }: ErrorPageProps) {
  return (
    <main id="main" className="flex-1">
      <LoadError title="This page didn't load." retry={retry} />
    </main>
  );
}
