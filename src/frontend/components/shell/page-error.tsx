"use client";

import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";
import { LogoBar } from "./logo-bar";

type PageErrorProps = Pick<ErrorPageProps, "retry"> & { title?: string; className?: string };

export function PageError({ title = "This page didn’t load.", retry, className }: PageErrorProps) {
  return (
    <div className={className}>
      <LogoBar className="wide:hidden" />
      <LoadError title={title} retry={retry} className="pt-15.5 wide:pt-34" />
    </div>
  );
}
