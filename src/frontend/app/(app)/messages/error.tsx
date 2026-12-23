"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

export default function MessagesError({ retry }: ErrorPageProps) {
  return (
    <LoadError
      as="h2"
      title="This conversation didn’t load."
      retry={retry}
      className="flex-1 justify-center bg-canvas"
    />
  );
}
