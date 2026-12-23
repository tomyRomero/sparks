import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPage, DemoWay, OtherWay } from "@/components/auth/auth-page";
import { hasDemo } from "@/lib/auth/demo";
import { safeReturnPath, signInHref } from "@/lib/auth/return-path";
import { getViewer } from "@/lib/auth/viewer";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const { next } = await searchParams;
  const returnTo = safeReturnPath(typeof next === "string" ? next : null);
  if (await getViewer()) redirect(returnTo);

  return (
    <AuthPage title="Create an account">
      <SignUpForm returnTo={returnTo} />
      {(await hasDemo()) && <DemoWay returnTo={returnTo} />}
      <OtherWay question="Have an account?" href={signInHref(returnTo)}>
        Sign in
      </OtherWay>
    </AuthPage>
  );
}
