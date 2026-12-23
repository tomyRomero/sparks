"use client";

import { LogoBar } from "@/components/shell/logo-bar";
import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

/** For when the frame itself can't load, so there's no navigation to show it in. */
export default function SiteError({ retry }: ErrorPageProps) {
  return (
    <div className="mx-auto w-full md:w-column wide:pt-6">
      <LogoBar />
      <main>
        <LoadError title="Sparks didn’t load." retry={retry} />
      </main>
    </div>
  );
}
