import type { Metadata } from "next";
import { ComposerPage } from "@/components/compose/composer-page";
import { requireViewer } from "@/lib/auth/viewer";

export const metadata: Metadata = { title: "New spark" };

export default async function CreatePage() {
  return <ComposerPage viewer={await requireViewer("/create")} />;
}
