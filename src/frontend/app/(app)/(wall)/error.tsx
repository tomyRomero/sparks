"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

export default function WallError({ retry }: ErrorPageProps) {
  return (
    <LoadError
      title="This wall didn’t load."
      retry={retry}
      className="mx-auto max-w-column wide:mx-0 wide:pt-6 wide:pl-6.5"
    />
  );
}
