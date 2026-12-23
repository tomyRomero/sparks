"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

/** Below the head of home, which has loaded. */
export default function FeedError({ retry }: ErrorPageProps) {
  return <LoadError as="h2" title="This page didn’t load." retry={retry} />;
}
