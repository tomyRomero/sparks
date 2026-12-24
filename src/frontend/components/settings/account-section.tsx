"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ForwardIcon } from "@/components/ui/icons";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { SettingsSection } from "./settings-section";

export function AccountSection() {
  const { signingOut, signOut, question } = useSignOut();
  return (
    <SettingsSection title="Account">
      <Link href="/settings/account" className="flex min-h-form items-center gap-3">
        <span>
          <span className="block text-name">Password and devices</span>
          <span className="block text-fine/[1.35] text-soft">Or delete your account</span>
        </span>
        <ForwardIcon className="ml-auto text-soft" />
      </Link>
      <Button
        variant="secondary"
        onClick={signOut}
        disabled={signingOut}
        aria-busy={signingOut}
        className="justify-self-start"
      >
        {signingOut ? "Signing out…" : "Sign out"}
      </Button>
      {question}
    </SettingsSection>
  );
}
