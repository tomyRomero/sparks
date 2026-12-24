"use client";

import { PageError } from "@/components/shell/page-error";
import type { ErrorPageProps } from "@/components/ui/load-error";

/** Shows when a section's own layout fails, such as the inbox beside a conversation. */
export default function SectionError({ retry }: ErrorPageProps) {
  return (
    <main id="main" className="mx-auto w-full md:w-column wide:mx-0 wide:w-auto wide:pt-6">
      <PageError retry={retry} />
    </main>
  );
}
