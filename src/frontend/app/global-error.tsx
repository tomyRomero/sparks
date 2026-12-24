"use client";

import type { ErrorPageProps } from "@/components/ui/load-error";
import SiteError from "./error";
// This page replaces the root layout and has to bring the styles itself.
import "./globals.css";

export default function GlobalError(props: ErrorPageProps) {
  return (
    <html lang="en">
      <body>
        <title>Sparks</title>
        <SiteError {...props} />
      </body>
    </html>
  );
}
