import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { safeReturnPath, signInHref } from "@/lib/auth/return-path";
import { getViewer } from "@/lib/auth/viewer";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const { next } = await searchParams;
  const returnTo = safeReturnPath(typeof next === "string" ? next : null);
  if (await getViewer()) redirect(returnTo);

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Join Sparks</h1>
      <p className="mt-2 text-muted">Share your first spark in a minute.</p>
      <SignUpForm returnTo={returnTo} />
      <p className="mt-8 text-sm text-muted">
        Already have an account?{" "}
        <Link href={signInHref(returnTo)} className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
