"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

export default function PageError({ retry }: ErrorPageProps) {
  return <LoadError title="This page didn't load." retry={retry} />;
}
