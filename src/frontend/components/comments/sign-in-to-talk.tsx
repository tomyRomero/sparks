"use client";

import Link from "next/link";
import { signInHref } from "@/lib/auth/return-path";
import { useHere } from "@/lib/auth/use-here";

/** Stands where a member has the line to write in, and brings a guest back here after. */
export function SignInToTalk({ children }: { children: string }) {
  const here = useHere();
  return (
    <Link href={signInHref(here)} className="flex h-touch items-center text-control text-blue">
      {children}
    </Link>
  );
}
