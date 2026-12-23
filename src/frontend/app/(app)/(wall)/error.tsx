"use client";

import { PageError } from "@/components/shell/page-error";
import type { ErrorPageProps } from "@/components/ui/load-error";

export default function WallError({ retry }: ErrorPageProps) {
  return (
    <PageError
      title="This wall didn’t load."
      retry={retry}
      className="mx-auto max-w-column wide:mx-0 wide:pt-6 wide:pl-6.5"
    />
  );
}
