"use client";

import { LogoBar } from "@/components/shell/logo-bar";
import { type ErrorPageProps, LoadError } from "@/components/ui/load-error";

/** Shown when the app's layout itself fails, navigation included. */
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
