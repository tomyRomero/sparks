import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Nothing here" };

/** An address nothing else answers, so the page that says so has the app around it. */
export default function Nowhere() {
  notFound();
}
