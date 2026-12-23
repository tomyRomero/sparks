"use client";

import { useRouter } from "next/navigation";
import { BackIcon } from "@/components/ui/icons";

/** Goes back, or to `fallback` when there's no history (a shared link). */
export function BackButton({ fallback }: { fallback: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="ml-0.5 grid size-control shrink-0 place-items-center rounded-full hover:bg-say md:-ml-3 wide:absolute wide:-left-13 wide:ml-0"
    >
      <BackIcon />
      <span className="sr-only">Back</span>
    </button>
  );
}
