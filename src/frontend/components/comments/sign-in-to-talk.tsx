"use client";

import Link from "next/link";
import { signInHref } from "@/lib/auth/return-path";
import { useHere } from "@/lib/auth/use-here";

export function SignInToTalk({ children }: { children: string }) {
  const here = useHere();
  return (
    <Link href={signInHref(here)} className="flex h-touch items-center text-control text-blue">
      {children}
    </Link>
  );
}
