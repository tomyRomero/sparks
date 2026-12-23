import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { safeReturnPath, signUpHref } from "@/lib/auth/return-path";
import { getViewer } from "@/lib/auth/viewer";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { next, reset } = await searchParams;
  const returnTo = safeReturnPath(typeof next === "string" ? next : null);
  if (await getViewer()) redirect(returnTo);

  return (
    <>
      <h1 className="font-display text-3xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-muted">Sign in with your email or username.</p>
      <SignInForm returnTo={returnTo} passwordReset={reset === "1"} />
      <p className="mt-8 text-sm text-muted">
        New to Sparks?{" "}
        <Link href={signUpHref(returnTo)} className="font-medium text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
