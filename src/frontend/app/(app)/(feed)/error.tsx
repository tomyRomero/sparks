"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

export default function FeedError({ retry }: ErrorPageProps) {
  return <LoadError as="h2" title="This page didn’t load." retry={retry} />;
}
