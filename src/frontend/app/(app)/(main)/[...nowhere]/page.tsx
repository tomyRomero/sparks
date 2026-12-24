import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Nothing here" };

/** Catches every unknown address, to show the 404 page inside the app's navigation. */
export default function Nowhere() {
  notFound();
}
