import type { Metadata } from "next";
import { OldLink, ResetPassword } from "./reset-password";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  return typeof token === "string" && token ? <ResetPassword token={token} /> : <OldLink />;
}
