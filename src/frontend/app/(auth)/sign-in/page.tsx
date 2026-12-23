import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPage, DemoWay, OtherWay } from "@/components/auth/auth-page";
import { hasDemo } from "@/lib/auth/demo";
import { safeReturnPath, signUpHref } from "@/lib/auth/return-path";
import { getViewer } from "@/lib/auth/viewer";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { next, reset } = await searchParams;
  const returnTo = safeReturnPath(typeof next === "string" ? next : null);
  if (await getViewer()) redirect(returnTo);

  return (
    <AuthPage title="Sign in">
      <SignInForm returnTo={returnTo} passwordReset={reset === "1"} />
      {(await hasDemo()) && <DemoWay returnTo={returnTo} />}
      <OtherWay question="New here?" href={signUpHref(returnTo)}>
        Create an account
      </OtherWay>
    </AuthPage>
  );
}
